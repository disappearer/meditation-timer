import { interruptionNotice } from "./interruptions";

describe("interruptionNotice", () => {
  it("says when Do Not Disturb is off", () => {
    expect(interruptionNotice(1)).toBe("Do Not Disturb is off");
  });

  it("warns that total silence also silences the bells", () => {
    expect(interruptionNotice(3)).toBe("Total silence is on: bells won't sound");
  });

  it.each([2, 4])("stays quiet when Do Not Disturb is on (filter %d)", (filter) => {
    expect(interruptionNotice(filter)).toBeNull();
  });

  it.each([0, undefined])("stays quiet when the phone doesn't say (%s)", (filter) => {
    expect(interruptionNotice(filter)).toBeNull();
  });
});
