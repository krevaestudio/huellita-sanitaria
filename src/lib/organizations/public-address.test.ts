import { describe, expect, it } from "vitest";
import {
  displayAddress,
  donationAddress,
  platformAddress,
  profileAddress,
  resolveSheltersDomain,
  shelterRoute,
} from "./public-address";

const off = { domain: undefined, siteUrl: "https://huellita.example" };
const on = { domain: "huellita.example", siteUrl: "https://huellita.example" };
const local = { domain: "localhost:3000", siteUrl: undefined };

describe("resolveSheltersDomain", () => {
  it.each([
    ["huellita.example", "huellita.example"],
    [" Huellita.Example ", "huellita.example"],
    ["localhost:3000", "localhost:3000"],
    [undefined, null],
    ["", null],
    ["https://huellita.example", null],
    ["*.huellita.example", null],
    ["huellita.example/refugios", null],
    ["-huellita.example", null],
  ])("reads %j as %j", (value, domain) => {
    expect(resolveSheltersDomain(value)).toBe(domain);
  });
});

describe("addresses", () => {
  it("uses paths of the app without a domain", () => {
    expect(profileAddress("el-refugio", off)).toBe("/refugios/el-refugio");
    expect(donationAddress("el-refugio", off)).toBe("/refugios/el-refugio/donar");
    expect(platformAddress("/acerca-de", off)).toBe("/acerca-de");
  });

  it("uses the shelter's subdomain with one", () => {
    expect(profileAddress("el-refugio", on)).toBe("https://el-refugio.huellita.example/");
    expect(donationAddress("el-refugio", on)).toBe("https://el-refugio.huellita.example/donar");
    expect(platformAddress("/acerca-de", on)).toBe("https://huellita.example/acerca-de");
  });

  it("works on a local machine, without https or a site URL", () => {
    expect(donationAddress("el-refugio", local)).toBe("http://el-refugio.localhost:3000/donar");
    expect(platformAddress("/acerca-de", local)).toBe("http://localhost:3000/acerca-de");
  });

  it("keeps the path for a shelter whose subdomain is the app itself", () => {
    const app = { domain: "huellita.example", siteUrl: "https://turnos.huellita.example" };
    expect(profileAddress("turnos", app)).toBe("/refugios/turnos");
    expect(profileAddress("www", on)).toBe("/refugios/www");
  });

  it("is shown without the protocol", () => {
    expect(displayAddress("https://el-refugio.huellita.example/")).toBe("el-refugio.huellita.example");
    expect(displayAddress("https://el-refugio.huellita.example/donar")).toBe("el-refugio.huellita.example/donar");
    expect(displayAddress("/refugios/el-refugio")).toBe("/refugios/el-refugio");
  });
});

describe("shelterRoute", () => {
  it.each([
    ["el-refugio.huellita.example", "/", "/refugios/el-refugio"],
    ["El-Refugio.Huellita.Example", "/", "/refugios/el-refugio"],
    ["el-refugio.huellita.example", "/donar", "/refugios/el-refugio/donar"],
    // Everything else is not found: nobody signs in on a shelter's address.
    ["el-refugio.huellita.example", "/iniciar-sesion", "/refugios/-"],
    ["el-refugio.huellita.example", "/refugios/otro", "/refugios/-"],
    ["el-refugio.huellita.example", "//evil.example/x", "/refugios/-"],
    // Names no shelter can have lead to the "does not exist" page.
    ["a.b.huellita.example", "/", "/refugios/-"],
    ["...huellita.example", "/", "/refugios/-"],
  ])("sends %s%s to the right place", (host, pathname, route) => {
    expect(shelterRoute(host, pathname, on)).toBe(route);
  });

  it.each(["huellita.example", "www.huellita.example", "my-app.vercel.app", "el-refugio.huellita.example.evil.example", "evilhuellita.example", null])(
    "leaves %j to the app",
    (host) => expect(shelterRoute(host, "/", on)).toBeNull(),
  );

  it("does nothing without a domain, and never takes over the app's own address", () => {
    expect(shelterRoute("el-refugio.huellita.example", "/", off)).toBeNull();
    const app = { domain: "huellita.example", siteUrl: "https://app.huellita.example" };
    expect(shelterRoute("app.huellita.example", "/", app)).toBeNull();
    expect(shelterRoute("el-refugio.huellita.example", "/mi-cuenta", app)).toBe("/refugios/-");
  });

  it("works on a local machine", () => {
    expect(shelterRoute("el-refugio.localhost:3000", "/donar", local)).toBe("/refugios/el-refugio/donar");
    expect(shelterRoute("localhost:3000", "/", local)).toBeNull();
  });
});
