import siteVersions from "virtual:hm-versions";

// The launcher resolves the published release at install time; source reviews stay versioned.
export const HIVE_RELEASE_URL = "https://github.com/HiveMagnus/Hive/releases/latest";
// The signed suite release the product details are reviewed against, and the versions it pins, from
// data/versions.json (regenerate it with scripts/sync-versions.mjs when a release ships).
export const HIVE_SUITE_VERSION = siteVersions.suite;
export const HIVE_SUITE_RELEASE_URL = `https://github.com/HiveMagnus/Hive/releases/tag/v${HIVE_SUITE_VERSION}`;
export const pin = (component: string): string => {
  const version = siteVersions.versions[component];
  if (!version) throw new Error(`Hive ${HIVE_SUITE_VERSION} pins no ${component}`);
  return version;
};
