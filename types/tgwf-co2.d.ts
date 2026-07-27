declare module "@tgwf/co2" {
  export class co2 {
    constructor(options?: { model?: "swd" | "1byte"; version?: number });
    perVisit(bytes: number, green?: boolean): number;
    perByte(bytes: number, green?: boolean): number;
  }
}
