/* ============================================================
   toys.js — data-driven toy roster.
   To add a new toy: add one object here and drop an SVG in
   assets/images/toys/. Nothing else needs to change.
   ============================================================ */

const TOYS = [
  {
    id: "bunny",
    name: "Bunny",
    image: "assets/images/toys/bunny.svg",
    message: "You're my bunny, and yk what that means hehe.",
    position: { x: 24, y: 34 },
    secret: false,
  },
  {
    id: "bear",
    name: "Bear",
    image: "assets/images/toys/bear.svg",
    message: "I am your original Bear though. But this is for whenever you need a hug and I'm not there.",
    position: { x: 42, y: 30 },
    secret: false,
  },
  {
    id: "penguin",
    name: "Penguin",
    image: "assets/images/toys/penguin.svg",
    message: "Cuddle with you on rainy and cold weathersss.",
    position: { x: 60, y: 36 },
    secret: false,
  },
  {
    id: "cat",
    name: "Cat",
    image: "assets/images/toys/cat.svg",
    message: "My cutie caaat. Playful and always in heat. (I mean, the cat, not you.)",
    position: { x: 76, y: 32 },
    secret: false,
  },
  {
    id: "fox",
    name: "Fox",
    image: "assets/images/toys/fox.svg",
    message: "I am your mischievous little fox, u just got deceived.",
    position: { x: 32, y: 58 },
    secret: false,
  },
  {
    id: "puppy",
    name: "Puppy",
    image: "assets/images/toys/puppy.svg",
    message: "Loyal, a little goofy, and always happy to see you, just like me.",
    position: { x: 52, y: 62 },
    secret: false,
  },
  {
    id: "heart",
    name: "Heart",
    image: "assets/images/toys/heart.svg",
    message: "You already know what this one means.",
    position: { x: 70, y: 60 },
    secret: false,
  },
  {
    id: "secret",
    name: "???",
    image: "assets/images/toys/secret.svg",
    message: "Every version of you I've ever known, I've loved. Thank you for being mine.",
    position: { x: 50, y: 46 },
    secret: true,
  },
];

function getToyById(id) {
  return TOYS.find((t) => t.id === id);
}
