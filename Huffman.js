class Node {
  constructor(symbol, weight, left = null, right = null) {
    this.symbol = symbol;
    this.weight = weight;
    this.left = left;
    this.right = right;
  }
  isLeaf() { return this.left === null && this.right === null; }
}

function countFrequencies(text) {
  const freq = new Map();
  for (const ch of text) freq.set(ch, (freq.get(ch) || 0) + 1);
  return freq;
}

function buildTree(freq) {
  const list = [...freq].map(([s, w]) => new Node(s, w));
  if (list.length === 0) return null;
  if (list.length === 1) return new Node(null, list[0].weight, list[0], null);
  while (list.length > 1) {
    list.sort((a, b) => a.weight - b.weight);
    const a = list.shift();
    const b = list.shift();
    list.push(new Node(null, a.weight + b.weight, a, b));
  }
  return list[0];
}

function buildCodes(node, prefix = "", codes = new Map()) {
  if (node === null) return codes;
  if (node.isLeaf()) {
    codes.set(node.symbol, prefix || "0");
    return codes;
  }
  buildCodes(node.left, prefix + "0", codes);
  buildCodes(node.right, prefix + "1", codes);
  return codes;
}

function encode(text, codes) {
  let result = "";
  for (const ch of text) result += codes.get(ch);
  return result;
}

function decode(bits, root) {
  let result = "";
  let node = root;
  for (const bit of bits) {
    node = bit === "0" ? node.left : node.right;
    if (node.isLeaf()) {
      result += node.symbol;
      node = root;
    }
  }
  return result;
}

module.exports = { Node, countFrequencies, buildTree, buildCodes, encode, decode };

if (require.main === module) {
  const text = process.argv[2] || "абабагаламага";
  const freq = countFrequencies(text);
  const tree = buildTree(freq);
  const codes = buildCodes(tree);
  const total = [...text].length;

  console.log(`Фраза: "${text}" (${total} символів)`);
  console.log("Символ | Частота | Вага | Код");
  [...freq].sort((a, b) => b[1] - a[1]).forEach(([s, f]) =>
    console.log(`${s} | ${f} | ${(f / total).toFixed(2)} | ${codes.get(s)}`));

  const encoded = encode(text, codes);
  const bitsPerSymbol = Math.max(1, Math.ceil(Math.log2(freq.size)));
  const uniform = total * bitsPerSymbol;
  console.log(`\nЗакодований рядок: ${encoded}`);
  console.log(`Довжина кодом Хаффмана: ${encoded.length} біт`);
  console.log(`Довжина рівномірним кодом (${bitsPerSymbol} біт/символ): ${uniform} біт`);
  console.log(`Економія: ${(100 - encoded.length / uniform * 100).toFixed(1)}%`);
  console.log(`Декодовано: "${decode(encoded, tree)}"`);
}
