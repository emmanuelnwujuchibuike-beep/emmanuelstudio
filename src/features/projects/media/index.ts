import type { StaticImageData } from "next/image";
import clothingCampaign from "./clothing-campaign.webp";
import clothingStore from "./clothing-store.webp";
import frenzsaveAi from "./frenzsave-ai.webp";
import frenzsaveCover from "./frenzsave-cover.webp";
import frenzsaveDownload from "./frenzsave-download.webp";
import frenzsaveEarn from "./frenzsave-earn.webp";
import frenzsavePoster from "./frenzsave-poster.webp";
import frenzsaveSaasCover from "./frenzsave-saas-cover.webp";
import frenzsaveSiteMobile from "./frenzsave-site-mobile.webp";
import frenzsaveSite from "./frenzsave-site.webp";
import frenzsaveVertical from "./frenzsave-vertical.webp";
import hushlessCover from "./hushless-cover.webp";
import hushlessDark from "./hushless-dark.webp";
import hushlessHood from "./hushless-hood.webp";
import hushlessLook from "./hushless-look.webp";
import hushlessName from "./hushless-name.webp";
import hushlessRail from "./hushless-rail.webp";
import hushlessTee from "./hushless-tee.webp";
import outfitPlanner from "./outfit-planner.webp";
import rodoBooth from "./rodo-booth.webp";
import rodoCover from "./rodo-cover.webp";
import rodoFlat from "./rodo-flat.webp";
import rodoLogo from "./rodo-logo.webp";
import rodoMacro from "./rodo-macro.webp";
import rodoRoom from "./rodo-room.webp";
import rodoSite from "./rodo-site.webp";
import rodoTable from "./rodo-table.webp";

/**
 * The site's own portfolio pictures, by key. A project stored in the database
 * refers to one as `builtin:<key>`; it ships with the build (optimised, with
 * its size known). Uploaded pictures are `storage:<path>` instead.
 * Generated from the files in this folder: add a file, add a line.
 */
export const builtinMedia: Record<string, StaticImageData> = {
  "clothing-campaign": clothingCampaign,
  "clothing-store": clothingStore,
  "frenzsave-ai": frenzsaveAi,
  "frenzsave-cover": frenzsaveCover,
  "frenzsave-download": frenzsaveDownload,
  "frenzsave-earn": frenzsaveEarn,
  "frenzsave-poster": frenzsavePoster,
  "frenzsave-saas-cover": frenzsaveSaasCover,
  "frenzsave-site-mobile": frenzsaveSiteMobile,
  "frenzsave-site": frenzsaveSite,
  "frenzsave-vertical": frenzsaveVertical,
  "hushless-cover": hushlessCover,
  "hushless-dark": hushlessDark,
  "hushless-hood": hushlessHood,
  "hushless-look": hushlessLook,
  "hushless-name": hushlessName,
  "hushless-rail": hushlessRail,
  "hushless-tee": hushlessTee,
  "outfit-planner": outfitPlanner,
  "rodo-booth": rodoBooth,
  "rodo-cover": rodoCover,
  "rodo-flat": rodoFlat,
  "rodo-logo": rodoLogo,
  "rodo-macro": rodoMacro,
  "rodo-room": rodoRoom,
  "rodo-site": rodoSite,
  "rodo-table": rodoTable,
};
