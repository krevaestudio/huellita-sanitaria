import { describe, expect, it } from "vitest";
import { buildStoragePath, sanitizeFilename, titleFromFilename } from "./sanitize";

describe("sanitizeFilename", () => {
  it("strips accents and replaces spaces", () => {
    expect(sanitizeFilename("Análisis de sangre Ñandú.pdf")).toBe("analisis-de-sangre-nandu.pdf");
  });

  it("removes slashes and path traversal segments", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("etc-passwd");
    expect(sanitizeFilename("..\\..\\secret.pdf")).toBe("secret.pdf");
    expect(sanitizeFilename("a/b/c.png")).toBe("a-b-c.png");
  });

  it("never returns a hidden file or an empty name", () => {
    expect(sanitizeFilename(".env")).toBe("env");
    expect(sanitizeFilename("....")).toBe("file");
    expect(sanitizeFilename("")).toBe("file");
    expect(sanitizeFilename("???.pdf")).toBe("file.pdf");
  });

  it("lowercases the extension and collapses separators", () => {
    expect(sanitizeFilename("Receta   --  Dr__X.JPG")).toBe("receta-dr_x.jpg");
  });

  it("truncates very long names but keeps the extension", () => {
    const result = sanitizeFilename(`${"a".repeat(300)}.pdf`);
    expect(result.length).toBeLessThanOrEqual(100);
    expect(result.endsWith(".pdf")).toBe(true);
  });
});

describe("buildStoragePath", () => {
  it("puts the pet id as the first segment", () => {
    const path = buildStoragePath("pet-1", "uuid-1", "Mi Receta.pdf");
    expect(path).toBe("pet-1/uuid-1-mi-receta.pdf");
    expect(path.split("/")).toHaveLength(2);
  });
});

describe("titleFromFilename", () => {
  it("drops the extension and normalizes separators", () => {
    expect(titleFromFilename("analisis_sangre-2024.pdf")).toBe("analisis sangre 2024");
    expect(titleFromFilename("Ecografía abdominal.JPG")).toBe("Ecografía abdominal");
    expect(titleFromFilename("noext")).toBe("noext");
  });
});
