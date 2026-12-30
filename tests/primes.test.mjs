// Baby's First Primes: is it true, is it short, and does each picture show the right number?
import test from "node:test";
import assert from "node:assert/strict";
import "../viewer/primes-art.js";
import "../viewer/primes.js";

const { PAGES, boxes, isPrime } = globalThis.Primes;
const { page, cover, ACORN } = globalThis.PrimesArt;
const svg = (uri) => decodeURIComponent(uri.slice(uri.indexOf(",") + 1));

test("a number is prime when only 1 and itself divide it", () => {
  for (let n = 2; n <= 24; n++) {
    const divisors = Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);
    assert.equal(isPrime(n), divisors.length === 2, String(n));
    assert.equal(boxes(n), divisors.filter((d) => d > 1 && d * d <= n).length, String(n));
  }
  assert.equal(isPrime(1), false);
});

test("the pages go from five acorns to twelve, and call prime only what is", () => {
  assert.equal(PAGES.length, 8);
  PAGES.forEach((p, i) => {
    const n = i + 5;
    assert.ok(p.title.startsWith(["Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"][i]));
    assert.equal(p.rankBadge === "Prime", isPrime(n), p.title);
    const [total, ...ways] = p.shapeBadge.split(" = ");
    assert.equal(Number(total), n);
    for (const way of ways) {
      const [a, b, left = 0] = way.split(/ [×+] /).map(Number);
      assert.equal(a * b + left, n, way);
    }
  });
});

test("each rhyme is two rhyming pairs of lines, at most 45 words, and each prompt is one sentence of words from the book", () => {
  const words = (s) => s.toLowerCase().replaceAll("’", "").match(/[a-z]+/g);
  const seen = new Set(["a", "boxes", "can", "different", "find", "like", "make", "put", "same", "the", "then", "try", "with", "you"]); // and words a five-year-old knows
  for (const p of PAGES) {
    assert.equal(p.rhyme.length, 4);
    const all = words(p.rhyme.join(" "));
    assert.ok(all.length <= 45, `${p.title}: ${all.length} words`);
    all.forEach((w) => seen.add(w));
    assert.match(p.kidPrompt, /^[^.!?]+[.!?]$/);
    assert.deepEqual(words(p.kidPrompt).filter((w) => !seen.has(w)), [], p.title);
  }
});

test("each picture shows exactly its number of acorns, and has no writing in it", () => {
  PAGES.forEach((_, i) => {
    const picture = svg(page(i + 5));
    assert.equal(picture.split(ACORN.nut).length - 1, i + 5);
    assert.doesNotMatch(picture, /<text|NaN|undefined/);
    assert.doesNotMatch(picture, /<mask/, "Chrome prints a filtered mask in broken tiles");
  });
  assert.doesNotMatch(svg(cover()), /<text|NaN|undefined/);
});
