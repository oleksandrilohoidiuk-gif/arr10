const fs = require("fs");

function buildTree(freq) {
  let list = [...freq].map(([s, w]) => ({ symbol: s, weight: w, left: null, right: null }));
  if (list.length === 1) return { symbol: null, weight: list[0].weight, left: list[0], right: null };
  while (list.length > 1) {
    list.sort((a, b) => a.weight - b.weight);
    const a = list.shift(), b = list.shift();
    list.push({ symbol: null, weight: a.weight + b.weight, left: a, right: b });
  }
  return list[0];
}

function buildCodes(node, prefix = "", codes = new Map()) {
  if (!node) return codes;
  if (!node.left && !node.right) { codes.set(node.symbol, prefix || "0"); return codes; }
  buildCodes(node.left, prefix + "0", codes);
  buildCodes(node.right, prefix + "1", codes);
  return codes;
}

function compress(input, output) {
  const data = fs.readFileSync(input);
  const freq = new Map();
  for (const b of data) freq.set(b, (freq.get(b) || 0) + 1);

  const header = Buffer.alloc(10 + freq.size * 5);
  header.write("HUF1", 0, "ascii");
  header.writeUInt32BE(data.length, 4);
  header.writeUInt16BE(freq.size, 8);
  let pos = 10;
  for (const [b, f] of freq) { header[pos++] = b; header.writeUInt32BE(f, pos); pos += 4; }

  let body = Buffer.alloc(0);
  if (data.length > 0) {
    const codes = buildCodes(buildTree(freq));
    const out = Buffer.alloc(Math.ceil(data.reduce((s, b) => s + codes.get(b).length, 0) / 8));
    let bitPos = 0;
    for (const b of data) {
      for (const bit of codes.get(b)) {
        if (bit === "1") out[bitPos >> 3] |= 0x80 >> (bitPos & 7);
        bitPos++;
      }
    }
    body = out;
  }
  fs.writeFileSync(output, Buffer.concat([header, body]));
  const total = header.length + body.length;
  console.log(`Стиснено: ${data.length} -> ${total} байт (${(total / data.length * 100).toFixed(1)}% від оригіналу)`);
}

function decompress(input, output) {
  const buf = fs.readFileSync(input);
  if (buf.toString("ascii", 0, 4) !== "HUF1") throw new Error("Це не архів HUF1");
  const length = buf.readUInt32BE(4);
  const n = buf.readUInt16BE(8);
  const freq = new Map();
  let pos = 10;
  for (let i = 0; i < n; i++) { freq.set(buf[pos], buf.readUInt32BE(pos + 1)); pos += 5; }

  const result = Buffer.alloc(length);
  if (length > 0) {
    const root = buildTree(freq);
    let node = root, written = 0;
    for (let bitPos = 0; written < length; bitPos++) {
      const bit = (buf[pos + (bitPos >> 3)] >> (7 - (bitPos & 7))) & 1;
      node = bit === 0 ? node.left : node.right;
      if (!node.left && !node.right) { result[written++] = node.symbol; node = root; }
    }
  }
  fs.writeFileSync(output, result);
  console.log(`Розпаковано: ${length} байт`);
}

const [cmd, input, output] = process.argv.slice(2);
if (cmd === "compress" && input && output) compress(input, output);
else if (cmd === "decompress" && input && output) decompress(input, output);
else console.log("Використання:\n  node archiver.js compress <вхід> <вихід.huf>\n  node archiver.js decompress <вхід.huf> <вихід>");
