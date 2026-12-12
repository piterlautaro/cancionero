import { describe, expect, it } from "vitest";
import { chordDiagramLabel, describeString } from "./diagram-label";
import { getChordShape } from "./shapes";

describe("diagram-label", () => {
  it("describe cada cuerda", () => {
    expect(describeString(0, -1)).toBe("6.ª muteada");
    expect(describeString(5, 0)).toBe("1.ª al aire");
    expect(describeString(1, 3)).toBe("5.ª traste 3");
  });

  it("construye la etiqueta del acorde", () => {
    expect(chordDiagramLabel("C", getChordShape("C"))).toBe(
      "Diagrama del acorde C: 6.ª muteada, 5.ª traste 3, 4.ª traste 2, 3.ª al aire, 2.ª traste 1, 1.ª al aire",
    );
  });

  it("indica el traste inicial si es mayor que 1", () => {
    // F#: baseFret 2, frets relativos [1,3,3,2,1,1] → trastes reales 2,4,4,3,2,2.
    expect(chordDiagramLabel("F#", getChordShape("F#"))).toBe(
      "Diagrama del acorde F# desde el traste 2: 6.ª traste 2, 5.ª traste 4, 4.ª traste 4, 3.ª traste 3, 2.ª traste 2, 1.ª traste 2",
    );
  });
});
