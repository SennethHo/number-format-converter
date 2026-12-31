(function () {
  "use strict";

  const inputText = document.getElementById("inputText");
  const outputText = document.getElementById("outputText");
  const errorPanel = document.getElementById("errorPanel");
  const errorList = document.getElementById("errorList");
  const outputCount = document.getElementById("outputCount");
  const statusMessage = document.getElementById("statusMessage");

  document.getElementById("convertButton").addEventListener("click", convertInput);
  document.getElementById("copyButton").addEventListener("click", copyOutput);
  document.getElementById("clearButton").addEventListener("click", clearAll);
  document.getElementById("pasteButton").addEventListener("click", pasteInput);

  function convertInput() {
    const lines = inputText.value.split(/\r?\n/);
    const results = [];
    const errors = [];

    lines.forEach(function (rawLine, index) {
      const line = rawLine.trim();
      if (!line) return;

      const conversion = convertLine(line, index + 1);
      if (conversion.error) {
        errors.push(conversion.error);
      } else {
        results.push.apply(results, conversion.output);
      }
    });

    if (errors.length > 0) {
      outputText.value = "";
      updateOutputCount(0);
      showErrors(errors);
      statusMessage.textContent = "Conversion stopped. Correct the listed lines.";
      errorPanel.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    hideErrors();
    outputText.value = results.join("\n");
    updateOutputCount(results.length);
    statusMessage.textContent = results.length
      ? "Conversion completed."
      : "Enter at least one line to convert.";
  }

  function convertLine(line, lineNumber) {
    const parts = line.split(/\s+/);
    const number = parts[0];

    if (!/^\d{4}$/.test(number)) {
      return fail(lineNumber, "the number must contain exactly 4 digits.");
    }

    const remainingText = parts.slice(1).join(" ");

    // Combined B/S ibox format: B5 S5(ibox) or B5 S5 (ibox).
    // B supplies the first value, S supplies the second value.
    const bsMatch = remainingText.match(
      /^B(\d+(?:\.\d+)?)\s+S(\d+(?:\.\d+)?)(?:\s*\(ibox\))?$/i
    );
    if (bsMatch) {
      const bCheck = validateValue(bsMatch[1], "B value", lineNumber);
      if (bCheck.error) return bCheck;
      const sCheck = validateValue(bsMatch[2], "S value", lineNumber);
      if (sCheck.error) return sCheck;
      return { output: ["**" + number + "#" + bsMatch[1] + "#" + bsMatch[2]] };
    }

    // S format, optionally followed by (ibox): S5 -> **1234#0#5.
    // It may also follow two normal values: 1234 3 2 S5.
    const sMatch = remainingText.match(
      /^(?:(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+)?S(\d+(?:\.\d+)?)(?:\s*\(ibox\))?$/i
    );
    if (sMatch) {
      const output = [];
      if (sMatch[1] !== undefined) {
        for (let i = 1; i <= 2; i += 1) {
          const check = validateValue(sMatch[i], i === 1 ? "first value" : "second value", lineNumber);
          if (check.error) return check;
        }
        output.push(number + "#" + sMatch[1] + "#" + sMatch[2]);
      }
      const check = validateValue(sMatch[3], "S value", lineNumber);
      if (check.error) return check;
      output.push("**" + number + "#0#" + sMatch[3]);
      return { output: output };
    }

    // Grouped A-E labels, e.g. 5ABC 3DE -> **1234#5#5#5#3#3.
    if (parts.length >= 2 && parts.slice(1).every(function (part) {
      return /^(?:\d+(?:\.\d+)?[A-E]+)+$/i.test(part);
    })) {
      const values = [];
      let labels = "";
      for (const part of parts.slice(1)) {
        const groups = part.matchAll(/(\d+(?:\.\d+)?)([A-E]+)/gi);
        for (const match of groups) {
          const check = validateValue(match[1], "labeled value", lineNumber);
          if (check.error) return check;
          labels += match[2].toUpperCase();
          for (let i = 0; i < match[2].length; i += 1) values.push(match[1]);
        }
      }
      if (labels !== "ABCDE") {
        return fail(lineNumber, "grouped labels must cover A, B, C, D, E exactly once and in order.");
      }
      return { output: [number + "**#" + values.join("#")] };
    }

    // Ibox formats: B5(ibox) or B5 (ibox) -> **1911#5
    if (/^B/i.test(remainingText)) {
      const iboxMatch = remainingText.match(
        /^B(\d+(?:\.\d+)?)\s*\(ibox\)$/i
      );

      if (!iboxMatch) {
        return fail(
          lineNumber,
          "ibox format must look like 'B5(ibox)' or 'B5 (ibox)'."
        );
      }

      const iboxValue = iboxMatch[1];
      const valueCheck = validateValue(iboxValue, "ibox value", lineNumber);
      if (valueCheck.error) return valueCheck;

      return { output: ["**" + number + "#" + iboxValue] };
    }

    // A-E format: 6182 3A 3B 3C 3D 3E -> 6182**#3#3#3#3#3
    if (parts.length === 6) {
      const expectedLetters = ["A", "B", "C", "D", "E"];
      const values = [];

      for (let index = 1; index < parts.length; index += 1) {
        const itemMatch = parts[index].match(/^(\d+(?:\.\d+)?)([A-E])$/i);
        const expectedLetter = expectedLetters[index - 1];

        if (!itemMatch || itemMatch[2].toUpperCase() !== expectedLetter) {
          return fail(
            lineNumber,
            "A-E format must contain values labeled A, B, C, D, and E in order."
          );
        }

        const valueCheck = validateValue(
          itemMatch[1],
          expectedLetter + " value",
          lineNumber
        );
        if (valueCheck.error) return valueCheck;
        values.push(itemMatch[1]);
      }

      return { output: [number + "**#" + values.join("#")] };
    }

    if (parts.length === 2) {
      const abcdeMatch = parts[1].match(/^(.+)ABCDE$/i);
      if (!abcdeMatch) {
        return fail(
          lineNumber,
          "use the normal, ABCDE, ibox, or labeled A-E format."
        );
      }

      const valueCheck = validateValue(abcdeMatch[1], "ABCDE value", lineNumber);
      if (valueCheck.error) return valueCheck;

      return {
        output: [number + "**#" + Array(5).fill(abcdeMatch[1]).join("#")]
      };
    }

    if (parts.length !== 3 && parts.length !== 4) {
      return fail(
        lineNumber,
        "expected 2 or 3 values after the 4-digit number."
      );
    }

    const valueNames = ["first value", "second value", "third value"];
    for (let index = 1; index < parts.length; index += 1) {
      const valueCheck = validateValue(parts[index], valueNames[index - 1], lineNumber);
      if (valueCheck.error) return valueCheck;
    }

    const output = [number + "#" + parts[1] + "#" + parts[2]];
    if (parts.length === 4) {
      output.push("**" + number + "#" + parts[3]);
    }

    return { output: output };
  }

  function validateValue(rawValue, valueName, lineNumber) {
    if (!/^\d+(?:\.\d+)?$/.test(rawValue)) {
      return fail(lineNumber, valueName + " must be a valid number.");
    }

    const value = Number(rawValue);
    if (value > 50) {
      return fail(
        lineNumber,
        valueName + " is " + rawValue + "; it must not exceed 50."
      );
    }

    return { value: value };
  }

  function fail(lineNumber, message) {
    return { error: "Line " + lineNumber + ": " + message };
  }

  function showErrors(errors) {
    errorList.textContent = "";
    errors.forEach(function (error) {
      const item = document.createElement("li");
      item.textContent = error;
      errorList.appendChild(item);
    });
    errorPanel.hidden = false;
  }

  function hideErrors() {
    errorList.textContent = "";
    errorPanel.hidden = true;
  }

  function updateOutputCount(count) {
    outputCount.textContent = count + (count === 1 ? " line" : " lines");
  }

  async function copyOutput() {
    if (!outputText.value) {
      statusMessage.textContent = "There is no output to copy.";
      return;
    }

    try {
      await navigator.clipboard.writeText(outputText.value);
    } catch (_) {
      outputText.focus();
      outputText.select();
      document.execCommand("copy");
      outputText.setSelectionRange(0, 0);
    }

    statusMessage.textContent = "Output copied to the clipboard.";
  }

  async function pasteInput() {
    try {
      const text = await navigator.clipboard.readText();
      inputText.value = text;
      statusMessage.textContent = "Text pasted.";
      inputText.focus();
    } catch (_) {
      statusMessage.textContent = "Press and hold inside the input box, then tap Paste.";
      inputText.focus();
    }
  }

  function clearAll() {
    inputText.value = "";
    outputText.value = "";
    updateOutputCount(0);
    hideErrors();
    statusMessage.textContent = "Ready";
    inputText.focus();
  }

  // Expose the pure conversion function for automated checks.
  window.NumberConverterCore = { convertLine: convertLine };

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./service-worker.js");
    });
  }
})();
