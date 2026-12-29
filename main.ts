const fs = require("fs");
const path = require("path");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const inputName = fs
  .readdirSync(inputDir)
  .find((name) => name.endsWith(".in"));

if (!inputName) {
  throw new Error("No .in file found in input directory");
}

const data = fs.readFileSync(path.join(inputDir, inputName));

// Stack of expected closing bracket bytes: '(' -> ')', '[' -> ']', '{' -> '}'.
let stack = new Uint8Array(1024);
let sp = 0;
let ok = true;

// Byte output buffer, grown by doubling; avoids building one string per line.
let outBuf = Buffer.alloc(65536);
let outLen = 0;

function emitLine() {
  if (outLen + 6 > outBuf.length) {
    const next = Buffer.alloc(outBuf.length * 2);
    outBuf.copy(next, 0, 0, outLen);
    outBuf = next;
  }
  if (ok && sp === 0) {
    // "true\n"
    outBuf[outLen++] = 116;
    outBuf[outLen++] = 114;
    outBuf[outLen++] = 117;
    outBuf[outLen++] = 101;
    outBuf[outLen++] = 10;
  } else {
    // "false\n"
    outBuf[outLen++] = 102;
    outBuf[outLen++] = 97;
    outBuf[outLen++] = 108;
    outBuf[outLen++] = 115;
    outBuf[outLen++] = 101;
    outBuf[outLen++] = 10;
  }
  sp = 0;
  ok = true;
}

for (let i = 0; i < data.length; i++) {
  const c = data[i];

  if (c === 10) {
    // LF: end of line.
    emitLine();
    continue;
  }

  if (!ok) {
    // Line already known unbalanced; only LF matters now.
    continue;
  }

  if (c === 40 || c === 91 || c === 123) {
    // '(', '[', '{' -> expected ')', ']', '}'
    if (sp === stack.length) {
      const next = new Uint8Array(stack.length * 2);
      next.set(stack);
      stack = next;
    }
    stack[sp++] = c === 40 ? 41 : c + 2;
  } else if (c === 41 || c === 93 || c === 125) {
    // ')', ']', '}'
    if (sp === 0 || stack[--sp] !== c) {
      ok = false;
      sp = 0;
    }
  }
  // All other bytes are ordinary characters and are ignored.
}

// Input is specified to end with LF, but handle a final unterminated line too.
if (data.length > 0 && data[data.length - 1] !== 10) {
  emitLine();
}

fs.mkdirSync(outputDir, { recursive: true });
const outputName = inputName.slice(0, -3) + ".out";
fs.writeFileSync(
  path.join(outputDir, outputName),
  outBuf.subarray(0, outLen)
);
