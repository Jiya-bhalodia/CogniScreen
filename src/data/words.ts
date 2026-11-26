/** 100 simple, concrete, everyday nouns (3-10 letters) for word memory. */
export const words = [
  "apple","banana","bread","butter","candle","carpet","chair","clock","coat","comb",
  "cup","curtain","door","drum","egg","fan","feather","fork","garden","glass",
  "glove","hammer","hat","honey","jacket","jar","kettle","key","kite","ladder",
  "lamp","leaf","lemon","letter","mango","mirror","mug","nail","needle","onion",
  "orange","pencil","pillow","plate","pocket","potato","pot","ribbon","ring","rope",
  "saucer","scarf","shirt","shoe","soap","sock","spoon","stool","table","towel",
  "tomato","tree","umbrella","vase","wallet","window","bucket","basket","blanket","bottle",
  "brush","button","cabbage","carrot","coin","cushion","drawer","flower","grapes","guitar",
  "horse","island","jug","kitten","lock","map","melon","bell","paper","parrot",
  "piano","rabbit","shelf","sugar","teapot","tiger","train","wheel","whistle","river",
];

export function pickWords(n = 3): string[] {
  const pool = [...words];
  const out: string[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!);
  return out;
}
