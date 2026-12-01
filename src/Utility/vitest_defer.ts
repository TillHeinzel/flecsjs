import { describe, SuiteFactory, test } from "vitest";

export function describeLater<o>(
  name: string | Function,
  fn?: SuiteFactory<object>,
  options?: number,
) {
  return describe.todo(name, fn, options);
}

export function describeMaybe<o>(
  name: string | Function,
  fn?: SuiteFactory<object>,
  options?: number,
) {
  return describe.todo(name, fn, options);
}

export function testLater<o>(
  name: string | Function,
  fn?: SuiteFactory<object>,
  options?: number,
) {
  return test.todo(name, fn, options);
}

export function testMaybe<o>(
  name: string | Function,
  fn?: SuiteFactory<object>,
  options?: number,
) {
  return test.todo(name, fn, options);
}
