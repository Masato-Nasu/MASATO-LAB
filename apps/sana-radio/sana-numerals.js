/* SANA Language numeral pronunciation. Works offline in browsers and Node.js. */
(function () {
  "use strict";

  const digits = Object.freeze(["roze", "chiii", "ni", "nsa", "nyo", "goi", "kuroi", "chishia", "chihai", "kyue"]);
  const thousandRoot = "nse2";
  const places = Object.freeze(["", "ju", "kuhya", thousandRoot.replace("2", digits[2])]);
  const numericLiteral = /^([+-]?)([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\.([0-9]+))?$/;
  const dateLiteral = /^(?:([0-9]{1,4})年([0-9]{1,2})月([0-9]{1,2})日|([0-9]{4})([-/])([0-9]{1,2})\5([0-9]{1,2}))$/;
  const timeLiteral = /^(?:([0-9]{1,2})時(?:([0-9]{1,2})分)?(?:([0-9]{1,2})秒)?|([0-9]{1,2}):([0-9]{2})(?::([0-9]{2}))?)$/;
  const ascii = text => text.replace(/[！-～]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xfee0)).replace(/−/g, "-");
  const readDigits = value => Array.from(value, digit => digits[digit]).join(" ");

  function readGroup(group) {
    const words = [];
    for (let i = 0; i < group.length; i++) {
      const digit = group[i];
      const place = group.length - i - 1;
      if (digit === "0") continue;
      if (!place || digit !== "1") words.push(digits[digit]);
      if (place) words.push(places[place]);
    }
    return words;
  }

  function readInteger(value) {
    const words = [];
    for (let end = value.length, exponent = 0; end > 0; end -= 4, exponent += 4) {
      const group = value.slice(Math.max(0, end - 4), end).replace(/^0+/, "");
      if (!group) continue;
      const coefficient = exponent && group === "1" ? [] : readGroup(group);
      const place = exponent === 0 ? [] : exponent === 4 ? ["nma"] : ["take", readDigits(String(exponent)), "take"];
      words.push([...coefficient, ...place].join(" "));
    }
    return words.reverse().join(" ") || digits[0];
  }

  function pronounceNumber(surface) {
    const match = numericLiteral.exec(ascii(surface));
    if (!match) return null;
    const [, sign, integer, fraction] = match;
    const value = integer.replace(/,/g, "");
    const integerReading = /^0[0-9]/.test(value) ? readDigits(value) : readInteger(value);
    return [
      sign === "-" ? "fui" : sign === "+" ? "iseo" : "",
      integerReading,
      fraction === undefined ? "" : "ntea " + readDigits(fraction)
    ].filter(Boolean).join(" ");
  }

  function pronounceDate(surface) {
    const match = dateLiteral.exec(ascii(surface));
    if (!match) return null;
    const [yearText, monthText, dayText] = match[1] ? match.slice(1, 4) : [match[4], match[6], match[7]];
    const year = Number(yearText), month = Number(monthText), day = Number(dayText);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const monthLengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (year < 1 || month < 1 || month > 12 || day < 1 || day > monthLengths[month - 1]) return null;
    return [readInteger(yearText), "nne", readInteger(monthText), "kitsu", readInteger(dayText), "chini"].join(" ");
  }

  function pronounceTime(surface) {
    const match = timeLiteral.exec(ascii(surface));
    if (!match) return null;
    const [hour, minute, second] = match[1] ? match.slice(1, 4) : match.slice(4, 7);
    if (+hour > 23 || +minute > 59 || +second > 59) return null;
    const words = [readInteger(hour), "ji"];
    if (minute !== undefined) words.push(readInteger(minute), "nbua");
    if (second !== undefined) words.push(readInteger(second), "ubyo");
    return words.join(" ");
  }

  function pronounceIdentifier(surface) {
    return surface.replace(/[0-9０-９]+/g, (run, start) => {
      const end = start + run.length;
      const before = start > 0 && !/\s/.test(surface[start - 1]) ? " " : "";
      const after = end < surface.length && !/\s/.test(surface[end]) ? " " : "";
      return before + readDigits(ascii(run)) + after;
    });
  }

  // ASCII-compatible forms are matched in a shadow string. Offsets still index the original.
  const textCandidates = /[0-9]{1,4}年[0-9]{1,2}月[0-9]{1,2}日|[0-9]{1,2}時(?:[0-9]{1,2}分)?(?:[0-9]{1,2}秒)?|[A-Za-z0-9]+(?:[._:/-][A-Za-z0-9]+)*|[+-]?[0-9]+(?:[.,:/-][A-Za-z0-9]+)*/g;
  const signedOrGrouped = /[+-][0-9]+(?:[.,:/-][A-Za-z0-9]+)*|[0-9]+(?:,[0-9]+)+(?:\.[0-9]+)?/y;

  function pronounceText(surface, { sana = false } = {}) {
    if (sana) {
      // The SANA serializer preserves ASCII decimal points and commas as literal tokens.
      surface = surface.replace(/(?<!\S)[+＋−－-]?[0-9０-９]+(?: +lit-2[ce] +[0-9０-９]+)+(?![^\s.,!?])/g, written => {
        const value = written.replace(/ +lit-2([ce]) +/g, (_, code) => code === "c" ? "," : ".");
        return pronounceNumber(value) ?? written;
      });
    }
    const normalized = ascii(surface);
    let output = "";
    let cursor = 0;
    for (const match of normalized.matchAll(textCandidates)) {
      let start = match.index;
      if (start < cursor) continue;

      // A leading sign belongs to the number outside of an ASCII identifier.
      if (start > cursor && /[+-]/.test(normalized[start - 1]) && !/[A-Za-z0-9]/.test(normalized[start - 2] || "")) start--;
      signedOrGrouped.lastIndex = start;
      const extended = signedOrGrouped.exec(normalized)?.[0] || "";
      const end = Math.max(match.index + match[0].length, start + extended.length);
      const token = normalized.slice(start, end);
      const original = surface.slice(start, end);
      let reading = null;
      if (/[0-9]/.test(token) && !(sana && /^[a-z]/.test(token))) {
        reading = pronounceDate(token) ?? pronounceTime(token) ?? pronounceNumber(token);
        if (reading === null && /^[A-Za-z0-9]+(?:[._/-][A-Za-z0-9]+)*$/.test(token)) {
          reading = pronounceIdentifier(original);
        }
      }
      output += surface.slice(cursor, start) + (reading ?? original);
      cursor = end;
    }
    return output + surface.slice(cursor);
  }

  const api = Object.freeze({ digits, pronounceNumber, pronounceDate, pronounceTime, pronounceIdentifier, pronounceText });
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.SanaNumerals = api;
})();
