import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
export const click = (page: Page, name: string) => button(page, name).click();

export async function open(page: Page, fake = true) {
  if (fake) await page.clock.install();
  await page.goto("/");
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
}

export async function example(page: Page, label = "정상 안내문") {
  await click(page, "연습용 안내문 보기");
  await page.getByLabel("연습용 예제").selectOption({ label });
}

export async function submit(page: Page) {
  await expect(button(page, "2. 안내문 확인하기")).toBeDisabled();
  await click(page, "1. 연습 자료 확인하기");
  await click(page, "2. 안내문 확인하기");
}

export async function finish(page: Page) {
  await click(page, "안내문 확인 마치기");
  await click(page, "처음으로 돌아가기");
  await expect(heading(page, "안내문을 이해해 볼까요?")).toBeFocused();
}

export async function noResult(page: Page) {
  await expect(page.getByRole("region", { name: "세 줄 요약" })).toHaveCount(0);
  await expect(page.getByText("해설 예시가 준비됐어요")).toHaveCount(0);
  await expect(page.getByText("원문 근거 보기")).toHaveCount(0);
}
