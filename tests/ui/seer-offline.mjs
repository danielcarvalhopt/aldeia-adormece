import { chromium, expect } from "@playwright/test";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const host = await browser.newPage({
  viewport: { width: 320, height: 568 },
  isMobile: true,
  hasTouch: true,
});
host.setDefaultTimeout(7000);
const errors = [];
host.on("pageerror", (e) => errors.push(e.message));
const tap = (name) => host.getByRole("button", { name, exact: true }).tap();
const action = host.locator(".seer-action");
const delivery = host.locator(".seer-delivery");
const result = host.locator(".vision-result");

async function nightWithoutAttack() {
  await tap("Adormecer a aldeia");
  const pack = host.locator(".manual-pack");
  await pack.locator("summary").tap();
  const wolf = await pack
    .locator("label")
    .first()
    .evaluate((el) => el.firstChild.textContent.trim());
  for (const select of await pack.locator("select").all()) {
    await select.selectOption({ label: "Não atacar" });
    await expect(select).toHaveValue("none");
  }
  for (const lock of await pack.locator("button").all()) await lock.tap();
  await tap("Concluir e continuar");
  await host.locator(".power-player summary").tap();
  await expect(action.locator(".pack-targets button")).toHaveCount(8);
  return wolf;
}

async function confirm(status) {
  await tap(/^Confirmar escolha definitiva/);
  await expect(host.locator(".seer-monitor")).toContainText(status);
  await tap("Já li · continuar");
  await expect(
    host.getByRole("button", { name: "Abrir votação" }),
  ).toBeEnabled();
  await expect(host.locator(".table-shortcut")).toContainText("8 vivos");
  await expect(result).toHaveCount(0);
}

try {
  await host.goto(process.env.BASE_URL || "http://127.0.0.1:3018");
  await tap("Quero narrar");
  await host.getByLabel("Nome da aldeia").fill("Visão presencial");
  await tap("Criar aldeia");
  await host.locator(".add-physical summary").tap();
  for (let i = 1; i <= 8; i++) {
    await host.getByLabel("Nome do jogador presencial").fill("Lugar " + i);
    await tap("Adicionar jogador");
  }

  const wolf = await nightWithoutAttack();
  const secret = wolf + " é Lobo.";
  await action.getByRole("button", { name: wolf, exact: true }).tap();
  await tap("Rever a minha escolha");
  await confirm("Escolheu " + wolf);
  await expect(delivery).toContainText("Resposta para transmitir");
  await expect(host.locator(".room-content")).not.toContainText(secret);
  await tap("Consultar em privado");
  await expect(result).toHaveText(secret);
  await expect(host.locator(".narrator-script")).not.toContainText(secret);
  await tap("Ocultar a resposta");
  await expect(result).toHaveCount(0);

  await tap("Abrir votação");
  await tap("Encerrar votação");
  await tap("Confirmar fecho");
  await nightWithoutAttack();
  await tap("Não usar o poder");
  await expect(action).toContainText("Passar esta noite");
  await confirm("Passou esta noite");
  await expect(delivery).toHaveCount(0);
  await expect(host.locator(".room-content")).not.toContainText(secret);
  expect(errors).toEqual([]);
  console.log(
    "Vidente OK · 8 cartas físicas · resposta privada · segunda noite sem visão",
  );
} finally {
  await browser.close();
}
