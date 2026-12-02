import {describe,expect,it} from "vitest";
import {isAllowedDocketTransition,isAllowedDisclosureTransition,requiresDocketDeadline,validateDisclosureReview} from "./routes/innovation.js";

describe("M7 prosecution docket invariants",()=>{
 it("requires explicit dates for formal response and hearing events",()=>{
  expect(requiresDocketDeadline("office_action")).toBe(true);
  expect(requiresDocketDeadline("response_deadline")).toBe(true);
  expect(requiresDocketDeadline("hearing")).toBe(true);
  expect(requiresDocketDeadline("filing")).toBe(false);
 });
 it("makes completed and cancelled docket events terminal",()=>{
  expect(isAllowedDocketTransition("open","completed")).toBe(true);
  expect(isAllowedDocketTransition("open","cancelled")).toBe(true);
  expect(isAllowedDocketTransition("completed","open")).toBe(false);\n  expect(isAllowedDocketTransition("completed","completed")).toBe(false);
  expect(isAllowedDocketTransition("cancelled","completed")).toBe(false);
 });
});
describe("M8 invention disclosure governance",()=>{
 it("enforces intake, review and terminal decisions",()=>{
  expect(isAllowedDisclosureTransition("draft","submitted")).toBe(true);
  expect(isAllowedDisclosureTransition("submitted","under_review")).toBe(true);
  expect(isAllowedDisclosureTransition("under_review","approved")).toBe(true);
  expect(isAllowedDisclosureTransition("under_review","rejected")).toBe(true);
  expect(isAllowedDisclosureTransition("approved","under_review")).toBe(false);\n  expect(isAllowedDisclosureTransition("approved","approved")).toBe(false);
  expect(isAllowedDisclosureTransition("rejected","approved")).toBe(false);
 });
 it("requires meaningful independent review rationale",()=>{
  expect(validateDisclosureReview("approved","Novel technical mechanism with documented differentiation")).toBe(true);
  expect(()=>validateDisclosureReview("approved","Looks good")).toThrow();
  expect(()=>validateDisclosureReview("submitted","A sufficiently long rationale")).toThrow();
 });
});
