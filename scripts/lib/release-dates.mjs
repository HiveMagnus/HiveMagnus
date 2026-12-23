// A published tag can fall off the first page without being withdrawn.
export async function hiveReleaseDates(request = fetch) {
  const dates = new Map();
  for (let page = 1; ; page++) {
    const response = await request(`https://api.github.com/repos/HiveMagnus/Hive/releases?per_page=100&page=${page}`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "hivemagnus-site-sync" },
    });
    if (!response.ok) throw new Error(`GitHub API ${response.status} listing Hive releases on page ${page}`);
    const releases = await response.json();
    for (const release of releases) {
      if (!release.draft && !release.prerelease) dates.set(release.tag_name, release.published_at.slice(0, 10));
    }
    if (releases.length < 100) return dates;
  }
}
