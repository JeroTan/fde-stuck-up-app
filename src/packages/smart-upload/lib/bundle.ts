import type { BundleSource } from "../types";

const revision = "d42786bdff8a7550316339c5fbf8f46caa83ea1b";
export const bundle: BundleSource = {
  files: [
    {
      path: "laya.onnx",
      size: 3807291,
      sha256: "a874eb254b58b0fcb1e7ad56fbb188c29d64e08c9a46b689433e1f52c66dba1e",
    },
    {
      path: "laya.onnx.data",
      size: 1685258240,
      sha256: "487746363a8da57bcadb4345352997d22a0fb90d70aa22c6856668d023242aba",
    },
    {
      path: "laya_config.json",
      size: 355,
      sha256: "c4fab3dd16b6ffdb432ae99334c77fca31e1b4beb0b81be76ca45f707709706a",
    },
    {
      path: "tokenizer/tokenizer.json",
      size: 3583228,
      sha256: "6c8aaa9a542084f2457eab775d4eeb51f92a70c0fd9de28d5edb0ddec3c08d30",
    },
    {
      path: "tokenizer/tokenizer_config.json",
      size: 308,
      sha256: "50044de60daaa73df97d262e15a40d4faf0160e7d742df64b377877a1320dd12",
    },
  ],
  async open(path, signal) {
    const response = await fetch(`https://huggingface.co/receptron/laya-onnx/resolve/${revision}/${path}`, {
      signal,
    });
    if (!response.ok || !response.body) throw new Error("Smart Upload download unavailable");
    return response.body;
  },
};
