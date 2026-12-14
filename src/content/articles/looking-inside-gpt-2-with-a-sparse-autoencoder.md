---
title: "Doing Brain Surgery On GPT"
description: "If you are interested in dissecting GPT-2's brain and steering it, continue reading."
socialImage: "/articles/looking-inside-gpt-2-with-a-sparse-autoencoder/og-image.png"
pubDate: 2026-12-13
tags:
  - AI
  - LLMs
math: true
draft: false
---

Give vanilla GPT-2 `"My plan for Monday is"`, and it rambles about *"a walk around the garden, some coffee, and morning tea with my family."* Same prompt, same model, same random seed, with one internal feature turned up inside layer 6: suddenly Monday is about *"the life and thought of my favorite poet, William Shakespeare."*

I didn't touch the prompt or fine-tune the weights. I found where `"poet"` lives inside GPT-2's activations and nudged it up while the model was thinking. Here is how you open up a language model, find its concepts, and steer it from the inside.

## Activations

The thing is, GPT doesn't have a built-in concept of categories. It doesn't *know* that a cat and a dog are both animals, it just learned a pattern. For us humans it makes intuitive sense that both are animals, while GPT just learns patterns and groups tokens by similarity. Often those patterns are things we can make sense of, like dog and cat both being animals, and sometimes it groups two tokens together in ways that make no sense to us at all.

For each token, GPT-2 has a list of 768 numbers called its *token embedding*, which it tweaks during training. When you write a prompt, it takes those embeddings and passes them through its 12 transformer blocks. Each block reads the current 768 numbers and adds its own update on top based on the surrounding context, rather than replacing them. That running scratchpad is called the **residual stream**.

Take the token `chat` in `"Le chat dort."` (French for "the cat sleeps"). It starts as 768 numbers at the embedding, and each block adds to that list as it moves through the model:

<token-to-activation>
<p>GPT-2 turns the token “chat” into a list of 768 numbers, drawn here as dots and wrapped into rows like text. Each block adds to these numbers rather than replacing them. After block 6, we pull this list out to inspect it.</p>
</token-to-activation>

Now put the exact same token `chat` into an English sentence, `"We chat often."` Both start with the exact same 768 numbers at the embedding, then diverge from block 1 onward as each layer mixes in the preceding word:

<token-contexts>
<p>The same token “chat”, at the same position, in two different contexts (“Le chat dort.” and “We chat often.”). Both start with the exact same 768 numbers at the embedding, then diverge from block 1 onward as each layer mixes in the preceding word.</p>
</token-contexts>

At first glance the two patterns look almost identical, but if you look closely you can spot differences. It's these differences we want to untangle. There is no single dot that means "French". It's a pattern spread across many numbers. No matter whether we write English, French, or German, the exact same slots dominate (and zero of the 768 numbers are actually zero). Because GPT-2 only gives 768 numbers to each token while tracking tens of thousands of concepts, every single slot ends up being part of multiple patterns at once.

So the idea is simple: we feed prompts into GPT-2, let them pass through 6 of the 12 layers, and capture the residual stream right there. The problem? We just get the 768 number snapshot, the "end result" of many overlapping concepts. Let's unwrap that.

## Why we can't just read the numbers

The same list of numbers can be reached by adding up completely different combinations of concepts, so looking at the final numbers alone won't tell you how they were made. Plus, GPT-2 has to pack far more concepts than it has slots.

Imagine a tiny world with just two slots: `[x, y]`. Normally, two slots hold two concepts at 90°, say `cat = [1, 0]` and `French = [0, 1]`, so a French cat (`"chat"`) is `[1, 1]`. To read a concept back, you take the dot product (`x₁·x₂ + y₁·y₂`), which asks how much the vector points in that concept's direction. Checking `cat` on `[1, 1]` gives `1·1 + 1·0 = 1`, while checking `cat` on plain `French` (`[0, 1]`) gives `0·1 + 1·0 = 0`. Zero bleed.

Now cram **5 concepts** into those same two slots like a 5-pointed star, spaced 72° apart. Since they aren't perpendicular anymore, writing `cat` leaks `+0.31` onto its neighbors (`French` and `Python`). Subtracting a `0.5` threshold and clipping negatives to zero (`ReLU(score - 0.5)`) wipes out those small leaks, so `cat` reads back cleanly on its own.

<superposition-star>
<p>2D superposition diagram comparing 2 perpendicular concepts (zero bleed) against 5 concepts spaced 72° apart: a single active concept (cat) survives the 0.5 threshold cleanly, while two active concepts (cat + music) cancel horizontally and point straight up into French, creating a ghost while losing both inputs.</p>
</superposition-star>

Click **cat + music** above to see the catch. When two concepts fire on the same token, their left and right parts (`+0.95` and `-0.95`) cancel out completely, leaving `[0.00, 0.62]` pointing straight up at `French`. Both `cat` and `music` drop below the `0.5` cutoff and disappear, while a ghost `French` shows up instead.

So why would GPT-2 take this deal? Because in **768 dimensions**, geometry works heavily in its favor. Two random directions in 768D aren't 72° apart; they land about **88° apart**, shrinking that neighbor leak from `0.31` down to roughly `0.04`. Pair that with **sparsity** (any given token only activates around 28 concepts at once), and GPT-2 can pack tens of thousands of nearly perpendicular concepts into 768 slots while keeping collisions rare. This trade-off is called **superposition**.

## Extracting the concepts with a Sparse Autoencoder

Now that we know why reading the 768-number residual stream directly doesn't work, the fix is to decompress it back into a much wider space where each concept gets its own slot. The tool for that is a **Sparse Autoencoder (SAE)**.

All an SAE does is find a higher-dimensional representation of the 768D residual stream that translates back cleanly to the original, while activating as few features as possible.

How wide? I chose **16,384** features (`2¹⁴`, about 21× wider than 768). That isn't a magic constant. It's a hyperparameter, just like GPT-2's 768 dimensions. Go much smaller and concepts stay tangled; go much larger (say 131,072) on a small dataset and features starve, die, and eat way more GPU memory.

The game plan is simple:
1. Run GPT-2 over a large pile of text (4 million tokens from `NeelNanda/pile-10k`) and save the layer-6 residual stream for every token.
2. Train the SAE on those 4M vectors: expand `768 → 16,384` (`encode`), then rebuild `16,384 → 768` (`decode`).
3. Optimize two competing goals at once: **rebuild the original 768 numbers faithfully** (so it can't just turn everything off) while **keeping as few of the 16,384 features active as possible**.

The entire model and training step fit in about 30 lines of PyTorch:

```python
class SAE(nn.Module):
    def __init__(self, d_model: int, d_sae: int):
        super().__init__()
        w_dec = torch.randn(d_sae, d_model)
        self.w_dec = nn.Parameter(w_dec / w_dec.norm(dim=1, keepdim=True))
        self.w_enc = nn.Parameter(self.w_dec.T.clone())
        self.b_enc = nn.Parameter(torch.zeros(d_sae))
        self.b_dec = nn.Parameter(torch.zeros(d_model))

    def encode(self, x):
        return torch.relu((x - self.b_dec) @ self.w_enc + self.b_enc)

    def decode(self, f):
        return f @ self.w_dec + self.b_dec

    def forward(self, x):
        f = self.encode(x)
        return self.decode(f), f
```

```python
def sae_loss(x, x_hat, f, l1_coeff):
    recon_loss = (x - x_hat).pow(2).sum(dim=1).mean()
    l1_loss = f.sum(dim=1).mean()
    return recon_loss + l1_coeff * l1_loss

# inside the training loop:
x_hat, f = sae(x)
loss = sae_loss(x, x_hat, f, l1_coeff_at(step))

opt.zero_grad()
loss.backward()
opt.step()

# keep every decoder row at length 1
with torch.no_grad():
    sae.w_dec /= sae.w_dec.norm(dim=1, keepdim=True)
```

One detail worth calling out is `l1_loss`. Ideally, we'd penalize the exact **count** of active features (the L0 norm). The problem is that a count isn't differentiable: nudging a feature from `1.0` down to `0.9` still counts as `1`, so gradient descent gets zero signal. Instead, we use a smooth workaround and sum up the feature values (`f.sum()`, the **L1 penalty**). Every active feature gets pulled toward zero on each step; useful features get defended by the reconstruction loss, while marginal ones get pushed all the way to `0`.

### Did it actually work?

At 16,384 features, the SAE has ~25M parameters (`768 × 16,384 × 2`) and trained for 15,000 steps (batch size `4,096`) in about **6.5 minutes** on an RTX 4080 SUPER. At step 0, with random weights, roughly 8,000 features fired on every token. By the end of training, that dropped to **~28 active features per token**, explaining **84%** of the variance on held-out activations. Even at 16,384 slots, **934 features (5.7%)** never fired once (dead features) and another **2,289** fired less than once per 10,000 tokens.

The sanity check that actually matters is the **splice test**: pause GPT-2 mid-forward-pass after block 6, swap the real residual stream for the SAE's reconstruction `x_hat`, and see how much worse GPT-2 gets at predicting the next token. Clean GPT-2 had a loss of **3.78**; with the SAE spliced in, it went to **3.98** (compared to **8.39** if you wipe layer 6 with the average activation), recovering **95.7%** of GPT-2's performance.

At the end of training, we have a model where passing in any token's layer-6 activation gives us a score for each of its 16,384 features.

## Reading GPT-2's Mind

When the SAE finishes training, it only tells us *which* of its 16,384 features fire, not what any of them mean. They are completely anonymous. It will tell you that feature `#231` and `#872` fired with scores `20` and `7`. Finding their meaning is our job.

### How To Label A Feature

The simplest way is to run our 4 million tokens through the SAE and, for each feature, pull the **20 text snippets where it fired the hardest**. Each snippet highlights the exact single token that triggered the feature (we also print a few tokens *after* it for our own benefit: GPT-2 couldn't see them yet because of causal attention, but seeing what came next makes it obvious when a feature is preparing to predict the next word).

Some features jump out immediately:
- **Feature `#7990`** fires almost exclusively on **`"poet"`**.
- **Feature `#14917`** fires on **`"diagnosis"`** and medical conditions.
- **Feature `#8144`** fires on **`"time"`** specifically inside `"for the first [time]"`. If you push its decoder vector straight through GPT-2's output layer (`lm_head`), the top next words it boosts are `" ever"` and `" imaginable"`.

### Careful: It's a trap

Only looking at a feature's 20 strongest firings means you're staring at the 20 most extreme outliers out of thousands. By plotting *all* firings along one line (from weak on the left to strong on the right), one immediately sees why this is a problem.

For a clean concept like Feature `#7990` ("poet"), the top 20 really do tell the truth: there's a clump of weak noise near zero, a clear gap, and then a tight *cluster* at the top that's all `"poet"`.

<feature-firings feature="7990">
</feature-firings>

Other features aren't binary switches at all, they're a *spectrum*. From the top 20 alone, Feature `#679` just looked like `"country"`. Looking across all its firings reveals a whole ladder of related places: it fires weakly on `"town"`, `"city"`, and `"county"`, ramps up on `"countries"`, and peaks on `"country"`. I don't know why, but this made me feel good haha.

<feature-firings feature="679">
</feature-firings>

And sometimes the top 20 is an outright trap. All top 10 examples of Feature `#10368` were `"behind the scenes"`. Once you plot all 2,129 firings, those turn out to be a handful of extreme outliers: 95% of the time, it's actually firing weakly on ordinary compound-word endings like `back-room`, `Bed-rooms`, and `Plug-ins`.

<feature-firings feature="10368">
</feature-firings>

## Doing Brain Surgery: Steering

Now to the fun part: steering.

The SAE learned how to tell which features activate for each token and how to translate them back into GPT-2's 768D representation. Those directions live in the decoder matrix $W_{\text{dec}}$. For example, the 768-number pattern for feature `#7990` is row 7990: `W_dec[7990]`. To be exact, it lives in the layer-6 residual stream, because that's what the SAE was trained on.

Until now we only read from GPT-2; we didn't write back to it. We can do that by attaching a PyTorch forward hook right after block 6. On every forward pass, before block 7 gets to read the residual stream, we add that feature's direction straight onto it:

```python
direction = sae.w_dec[7990].detach()  # "poet" (768 numbers, length 1)
strength = 20  # how much strength we add on top of GPT-2's natural activation

def steering_hook(module, inputs, output):
    if direction is None or strength == 0:
        return output
    out = output.clone()
    out[:, 1:, :] += strength * direction
    return out

model.transformer.h[5].register_forward_hook(steering_hook)
```

This makes blocks 7 through 12 think the earlier layers were talking about a poet, even though they weren't. Locking the random seed across runs means `strength = 0` is vanilla GPT-2, and any change comes purely from that single addition. Below are the recorded continuations across different features and strengths:

<steering-demo>
<p>Recorded GPT-2 small continuations for the same prompt and random seed across four steering strengths (0, 20, 40, 80) for features #7990 (poet), #14917 (diagnosis), #679 (country), #8144 (for the first time → ever), and a random unit-vector control.</p>
</steering-demo>

A few things worth clicking through above:

- **There's a sweet spot:** `poet` at `20` turns a normal Monday into Shakespeare; at `80` (about double its natural peak) grammar collapses into `"laureate laureate"`. Same curve for `diagnosis`: bipolar disorder at `40`, word soup at `80`.
- **Not every feature is a topic:** `first time` never changes what the sentence is about; it just floods the output with `"ever"` and `"since"`.

It works in reverse too: setting `poet` to `-40` on `"The poem was written by the famous"` strips the poetry right out, and GPT-2 finishes with `"writer of 'The Simpsons'"`.

So why do all of this? Because it's freakin funny and interesting. In [building GPT-2 from scratch](/articles/a-month-of-teaching-a-model-to-talk/), I implemented the architecture myself, and now I just wanted to poke it a bit and get a feeling for what concepts it actually learned.

I feel like we mostly treat LLMs as black boxes: you throw a prompt at them and hope for the best. Being able to open the model up, list its concepts, and nudge them from the inside is genuinely exciting. And the same family of techniques is what powers safety auditing and "abliterated" models (where a refusal direction is subtracted straight out of the weights).
