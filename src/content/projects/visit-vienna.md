---
title: "Visit Vienna"
description: "A painted map of Vienna to wander around in, with real trams, two seasons and houses you can look into."
year: 2026
status: "Shipped"
stack:
  - JavaScript
  - WebGL
  - Python
  - PyTorch
  - Cloudflare Workers
link: "https://visitvienna.app"
socialImage: "/projects/visit-vienna/og-image.jpg"
featured: true
---

I love those tiny isometric city maps, like [the one of San Francisco](https://sf.isopolis.city/). So I made one of Vienna.

If you still remember _The Simpsons: Tapped Out_, that's the feeling I was after: a little city from above, where everybody is up to something. You can explore endlessly and it somehow feels alive.

<figure class="prose-figure--diagram">
  <img
    src="/projects/visit-vienna/tapped-out.webp"
    width="1200"
    height="723"
    alt="Springfield in The Simpsons: Tapped Out, seen from above at an angle: the Simpsons' house, the Kwik-E-Mart and many characters walking around in the streets"
  />
  <figcaption>
    <span>The Simpsons: Tapped Out, © Electronic Arts / 20th Television</span>
  </figcaption>
</figure>

Mine is the real Vienna, though. And I wanted to go for a completely different look and feel. I wanted something cozy and soft. Soothing music, warm ambient sounds. With some cogs everyone can tweak how they want. Change the daytime, change the season, change the music.

<figure class="prose-figure--diagram">
  <video
    src="/projects/visit-vienna/opera.mp4"
    poster="/projects/visit-vienna/opera.webp"
    width="1280"
    height="800"
    autoplay
    muted
    loop
    playsinline
    aria-label="The Vienna State Opera on a snowy evening. The roof and the front open and show the staircase, the auditorium and the stage during a performance."
  ></video>
</figure>

I wanted something alive, but not only alive but something correct, something _almost_ useful. The goal of the project was not to build a product which people use every day, it's just a nice experience and something fun making.

For instance you can search for your own address, and that's probably the first thing you'll do. So it's not enough that the city _looks_ like Vienna. Your house has to be the right one, in the right place. Here is how that works.

## From open data to a painting

The City of Vienna publishes a crazy amount of open data: outlines and heights of the buildings, street trees, street lamps, tram tracks. This is the church on Mexikoplatz, right next to the Danube. Click through the steps:

<city-layers label="The church on Mexikoplatz, step by step" base="/projects/visit-vienna/layer-" layers='[["data","City data","What the City of Vienna publishes: outlines and heights, a circle for every tree, a cross for every street lamp."],["drawing","Drawing","A program builds the scene from the data and draws it with ink lines. The church is a model of its own, because the data doesn’t know pointed towers."],["painting","Painting","A small neural network paints over the drawing. Look at the walls of the big tower."],["night","Night","The same painting. Your browser calculates the light, and every lamp stands on its cross from the first step."],["summer","Summer","The same data once more, without the snow."]]'>
<p>Five pictures of the same place: outlines and heights from the city's open data, the drawing a program makes of them, the painted version, the same painting at night with lit street lamps, and the painting in summer.</p>
</city-layers>

A program turns the data into a drawing, and then a small neural network paints over it (and hell did it paint for the last 10ish days). Painting is all it's allowed to do. It can make a wall look like an old wall, but it can't move it somewhere else.

The data has its gaps, though. It knows that the walls of the big tower are 43 metres high, but not that there's a pointed roof on top. That's why the tower ends flat in the first step. So the famous buildings were modelled one by one.

## Painting a city in pieces

A whole city doesn't fit into one picture, so it's painted in pieces. The problem: if you paint two neighbouring pieces separately, they don't match. One gets a slightly darker roof, the other gets different brush strokes, and you end up with a line right through the city.

So I trained a small model on my own PC that is short-sighted on purpose. In [my GPT post](/articles/a-month-of-teaching-a-model-to-talk/), attention was the part that lets every position look at the ones before it. Here I want the opposite. The model has no attention, just small convolutions, so a pixel only depends on what's right around it. It needs a bit of randomness as well, otherwise every wall gets the same brush strokes. But that randomness is calculated from the position in the city, not rolled again for every piece.

Two pieces that overlap therefore paint the same thing in the same spot, without knowing about each other. Cut off the outer border, put them side by side, and there is no line.

That worked nicely until I added the districts on the other side of the Danube. Now new pieces had to meet a city that was already finished, and I got this:

<image-compare before="/projects/visit-vienna/bridge-before.webp" after="/projects/visit-vienna/bridge-after.webp" before-alt="The Reichsbrücke in two halves that do not meet: the road jumps sideways above the water" after-alt="The Reichsbrücke in one piece, with a pillar in the water" before-label="What I got" after-label="What I wanted" label="Move the divider between the broken and the repaired bridge" at="70">
<p>The Reichsbrücke before and after the repair: first two halves that do not meet, then one bridge.</p>
</image-compare>

To join an old and a new painting, you look for the line where the two differ the least and cut there. Water is perfect for that, because it looks the same in both. So the cut follows the Danube, until there is a bridge in the way:

<seam-cut>
<p>A river runs from top to bottom, with one bridge across it. The cheapest line between the old and the new painting follows the water and cuts through the bridge. When the bridge must not be cut, the line leaves the water and goes around the end of the bridge on land.</p>
</seam-cut>

One step across the bridge is cheaper than the long way around it. Bridges and buildings are now off limits for the cut, no matter how cheap it would be.

## Where is the tram?

Wiener Linien publishes when a tram leaves a stop, but not where it is right now. So the map has to work it out. Drag the time or press play:

<tram-clock>
<p>A tram leaves Schwarzenbergplatz at 14:02:00, Oper, Karlsplatz at 14:03:30 and Burgring at 14:05:00. Between two stops its position is estimated: as far along the track as the time is far along the clock. If the last departure is reported a minute later, the tram moves more slowly on the last stretch.</p>
</tram-clock>

If it's waiting at a red light somewhere, the map has no idea.

## Looking inside

A lot of buildings open up when you tap them. The Opera and the Rathaus of course, but also a library, a fire station and a tram depot. This is the Natural History Museum:

<figure class="prose-figure--diagram">
  <img
    src="/projects/visit-vienna/museum.webp"
    width="1520"
    height="1013"
    alt="The Natural History Museum cut open: dinosaur skeletons in one hall, a café under the dome, rooms full of display cases"
    loading="lazy"
  />
</figure>

The rooms follow the real ones as far as I could find out, and the people inside follow the opening hours. When the museum is closed, there's just a guard walking through it. And in the theatres they play what's really on that evening, as long as the programme is published.

## Who built it

Claude (Opus 5.6) wrote most of the code. But if you just ask for a map of Vienna, you don't get this one. The painter had to be trained for exactly this style, a pile of data sources had to agree with each other, and somebody had to look at the result again and again and say that the bridge is still broken. I know some of these streets by heart, which helps a lot with that.

Once I had the heart of the city right the most technical decisions were in place, after that it was more about taste. Claude did the generation and coordination of subagents. I reviewed videos, pictures, did some manual testing, requested automatic tests (Claude did a lot of that itself, but for some I did explicitly ask for).

Remember, this is a toy project. It's nothing critical. I wanted to have fun, see what Opus 5.6 is capable of and where the process shines and breaks. It broke mostly because Opus is still kinda lazy sometimes. E.g. the bridges. I noticed they are off, told Claude to look at it. It fixed one of them, did not even bother looking at the others. Holy AGI. Other than that, I requested some changes which needed large sections of the images to be redrawn. For some reason it wanted to not redraw them once with all the changes, but once for each change. That would have cost me multiples of the GPU time.

Besides that it was a blast. Claude proactively asked if we should test different models for the "open house" generations.

## What's real and what isn't

- **Real:** where buildings, streets, trees, lamps and tracks are, how tall the houses are, the departures, and the opening hours as far as they're published.
- **Made up:** the people, the cars, which windows are lit, and many details on the façades.
- **Missing:** the hills (Vienna is flat on this map, and it really isn't) and the shops in many streets.

I want every house to be as close to the real one as possible, but some are still off. If yours is, tap it and choose “Something wrong here?”, and I'll have a look.

_Data: [City of Vienna](https://data.wien.gv.at) (CC BY 4.0), © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors._
