import { expect, test, type Page } from "@playwright/test";

// Pocas pruebas de humo: la app arranca, el catálogo carga, una canción se abre y /setlists responde.
// Consultan por rol y nombre accesible. Cada prueba empieza con un `localStorage` vacío (contexto nuevo).

/** Falla la prueba si la página lanza una excepción no capturada. */
function failOnPageErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  return () => expect(errors, "excepciones no capturadas en la página").toEqual([]);
}

test("inicio: carga el catálogo y la búsqueda filtra", async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await page.goto("/");

  await expect(page).toHaveTitle(/Cancionero/);
  await expect(page.getByRole("heading", { level: 1, name: "Explorar" })).toBeVisible();
  const rindo = page.getByRole("link", { name: /A Ti Me Rindo/ });
  const aceite = page.getByRole("link", { name: /Aceite Fresco/ });
  await expect(rindo).toBeVisible();
  await expect(aceite).toBeVisible();

  await page.getByRole("searchbox", { name: "Buscar canción" }).fill("a ti me rindo");
  await expect(rindo).toBeVisible();
  await expect(aceite).toBeHidden();

  noErrors();
});

test("canción: se abre desde el catálogo, muestra acordes y el popover se cierra con Escape", async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await page.goto("/");

  await page.getByRole("link", { name: /A Ti Me Rindo/ }).click();
  await expect(page).toHaveURL(/\/song\/a-ti-me-rindo$/);
  await expect(page.getByRole("heading", { level: 1, name: "A Ti Me Rindo" })).toBeVisible();
  await expect(page.getByRole("toolbar", { name: "Opciones de lectura" })).toBeVisible();

  const chord = page.locator("[data-chord]").first();
  await expect(chord).toBeVisible();
  await chord.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  noErrors();
});

test("favoritas: se marca una canción y aparece en la píldora «Favoritas»", async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await page.goto("/");

  await page.getByRole("button", { name: "Favoritas" }).click();
  await expect(page.getByText("Aún no tienes favoritas")).toBeVisible();

  await page.getByRole("button", { name: "Todas", exact: true }).click();
  const star = page.getByRole("button", { name: "Favorita: A Ti Me Rindo" });
  await expect(star).toHaveAttribute("aria-pressed", "false");
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Favoritas" }).click();
  await expect(page.getByRole("link", { name: /A Ti Me Rindo/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Aceite Fresco/ })).toBeHidden();

  // La favorita sobrevive a una recarga y se ve también en la página de la canción.
  await page.goto("/song/a-ti-me-rindo");
  await expect(page.getByRole("button", { name: "Favorita: A Ti Me Rindo" })).toHaveAttribute("aria-pressed", "true");

  noErrors();
});

test("setlists: carga y ofrece crear el primero", async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await page.goto("/setlists");

  await expect(page.getByRole("heading", { level: 1, name: "Setlists" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Nueva lista" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Crear mi primer setlist" })).toBeVisible();

  noErrors();
});
