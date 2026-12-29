
function interpretRadioModel(
  model: string
): RadioModelInterpretation {
  const empty: RadioModelInterpretation = {
    raw: model,
    status: "unrecognized",
    idu: "",
    odu: "",
    power: "",
    frequency: "",
    bandwidth: "",
    modulation: "",
    capacity: "",
  };

  if (!model?.trim()) return empty;

  const normalized = model.trim().replace(/\s+/g, " ");

  const powerCodes: Record<string, string> = {
    H: "High Power",
    L: "Low Power",
    M: "Medium Power",
  };

  function formatOdu(value: string): string {
    const normalizedOdu = value.toUpperCase();

    if (normalizedOdu === "6V2") {
      return "600 V2";
    }

    return normalizedOdu;
  }

  function formatModulation(value: string): string {
    const match = value.toUpperCase().match(/^(\d+)Q$/);

    return match ? `${match[1]} QAM` : value.toUpperCase();
  }

  function formatCapacity(value: string): string {
    return `${value.replace(",", ".")} Mbps`;
  }

  /*
   * Exemplo:
   * CTRE6v2H18_28M 128Q 158
   *
   * IDU: CTR
   * ODU: 600 V2
   * Potência: High Power
   * Frequência: 18 GHz
   * Banda: 28 MHz
   * Modulação: 128 QAM
   * Capacidade: 158 Mbps
   */

  const match = normalized.match(
    /^CTR\s*E?(\d+V\d+)([A-Z])(\d+(?:[.,]\d+)?)_?(\d+(?:[.,]\d+)?M)\s+(\d+Q)\s+(\d+(?:[.,]\d+)?)(?:\s*MBPS)?$/i
  );

  if (match) {
    return {
      raw: model,
      status: "recognized",
      idu: "CTR",
      odu: formatOdu(match[1]),
      power:
        powerCodes[match[2].toUpperCase()] ||
        `Código ${match[2]}`,
      frequency: `${match[3].replace(",", ".")} GHz`,
      bandwidth: match[4]
        .toUpperCase()
        .replace("M", " MHz"),
      modulation: formatModulation(match[5]),
      capacity: formatCapacity(match[6]),
    };
  }

  // Interpretação parcial de nomenclaturas não reconhecidas.
  const partial: RadioModelInterpretation = {
    ...empty,
    status: "partial",
    idu: /^CTR/i.test(normalized) ? "CTR" : "",
  };

  const oduMatch = normalized.match(/(\d+V\d+)/i);

  if (oduMatch) {
    partial.odu = formatOdu(oduMatch[1]);
  }

  const frequencyMatch = normalized.match(
    /(\d+(?:[.,]\d+)?)\s*GHZ/i
  );

  if (frequencyMatch) {
    partial.frequency = `${frequencyMatch[1].replace(",", ".")} GHz`;
  } else {
    const compactFrequency = normalized.match(
      /[A-Z](\d{1,2})[_\s]/i
    );

    if (compactFrequency) {
      partial.frequency = `${compactFrequency[1]} GHz`;
    }
  }

  const bandwidthMatch = normalized.match(
    /(\d+(?:[.,]\d+)?M)\b/i
  );

  if (bandwidthMatch) {
    partial.bandwidth = bandwidthMatch[1]
      .toUpperCase()
      .replace("M", " MHz");
  }

  const modulationMatch = normalized.match(
    /(\d+Q)\b/i
  );

  if (modulationMatch) {
    partial.modulation = formatModulation(modulationMatch[1]);
  }

  const capacityMatch = normalized.match(
    /(\d+(?:[.,]\d+)?)\s*(?:MBPS)?$/i
  );

  if (capacityMatch) {
    partial.capacity = formatCapacity(capacityMatch[1]);
  }

  const powerMatch = normalized.match(
    /(?:CTR\s*E?\d+V\d+)([A-Z])/i
  );

  if (powerMatch) {
    partial.power =
      powerCodes[powerMatch[1].toUpperCase()] ||
      `Código ${powerMatch[1]}`;
  }

  const hasAnyInterpretation = Boolean(
    partial.idu ||
      partial.odu ||
      partial.frequency ||
      partial.bandwidth ||
      partial.modulation ||
      partial.capacity ||
      partial.power
  );

  return hasAnyInterpretation ? partial : empty;
}


