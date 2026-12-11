#!/usr/bin/env bash
# Hive:Magnus bootstrap: fetch a signed Hive release, verify it, and open guided setup.
#
#   curl -fsSL https://hivemagnus.com/install.sh | bash
#   curl -fsSL https://hivemagnus.com/install.sh | bash -s -- --release X.Y.Z
#
# What it does, and nothing else:
#
#   1. finds the release to start from: the one you name with --release X.Y.Z, otherwise the
#      newest published release;
#   2. clones that release tag of https://github.com/HiveMagnus/Hive.git into the directory the Hive
#      launcher keeps its releases in (~/.local/share/hive/releases/X.Y.Z, or under
#      HIVE_LAUNCHER_DIR), or reuses the checkout already there;
#   3. verifies it before running anything from it: the publisher key pinned below (or a key that
#      key handed over to, by rotation statements each signed by the key it retires) must have
#      signed the release manifest, and the manifest must pin exactly these controller files;
#   4. starts that release's hive.sh with your arguments, by default "--release latest".
#
# The launcher then resolves the release, verifies it again and opens guided setup, which shows
# its plan and changes nothing until you confirm. By hand, the same is a clone of a release tag
# and ./hive.sh --release latest.
#
# The one thing this script may install is git, with apt, and only after asking. It also needs
# curl, openssl and sha256sum, which it never installs.
# Source: https://github.com/HiveMagnus/HiveMagnus/blob/main/public/install.sh
set -Eeuo pipefail
umask 077

# Everything runs from main, called on the last line, so a download that stops early runs nothing.
main() {
  local repository=https://github.com/HiveMagnus/Hive.git
  local legacy_repository=https://github.com/ChefTaco/hive.git
  local index=https://api.github.com/repos/HiveMagnus/Hive/releases/latest
  local guide=https://hivemagnus.com/guides/hive.md
  local install_kind=''
  # SHA-256 of the Hive publisher's public key (DER). Releases are signed with it offline.
  local publisher=c0d0665a70969f37c8f1cffbdcf8e54df13626f8dbd4b5759a7c44843d86d1b2
  local base directory version='' previous='' argument terminal=false answer architecture tool tag staging='' work='' origin
  local release_position=-1 position release_record='' config='' manifest_path='' manifest
  local -a sudo=() arguments

  say() { printf 'Hive: %s\n' "$*" >&2; }
  die() { say "$*"; exit 1; }
  trap 'if [[ -n "${staging:-}" ]]; then rm -rf -- "$staging"; fi; if [[ -n "${work:-}" ]]; then rm -rf -- "$work"; fi' EXIT

  [[ "$(uname -s)" == Linux ]] || die "the suite installs on Linux (Ubuntu 22.04 or 24.04, Debian 12 or 13). See $guide"
  architecture=$(uname -m)
  case "$architecture" in
    x86_64|amd64|aarch64|arm64) ;;
    *) die "unsupported architecture $architecture: releases are published for amd64 and arm64 only";;
  esac
  [[ -n "${HOME:-}" || -n "${HIVE_LAUNCHER_DIR:-}" || -n "${XDG_DATA_HOME:-}" ]] || die 'set HOME or HIVE_LAUNCHER_DIR'
  base=${HIVE_LAUNCHER_DIR:-${XDG_DATA_HOME:-$HOME/.local/share}/hive/releases}

  # Piped from curl, standard input is the script, so questions are asked on the terminal itself.
  if [[ -t 0 ]]; then terminal=true
  elif { : < /dev/tty; } 2>/dev/null; then terminal=true; exec < /dev/tty
  fi
  (($#)) || set -- --release latest
  if [[ $terminal == false && "$*" == '--release latest' ]]; then
    die "guided setup asks questions and needs a terminal. Run this from an interactive shell, or see $guide for an unattended install"
  fi
  # An exact --release is the release to start from; anything else starts from the newest one.
  arguments=("$@")
  for position in "${!arguments[@]}"; do
    argument=${arguments[position]}
    [[ "$argument" != -- ]] || break
    if [[ "$previous" == --release ]]; then
      if [[ "$argument" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then version=$argument; fi
      if [[ "$argument" == latest ]]; then release_position=$position; fi
    fi
    previous=$argument
  done

  if ! command -v git >/dev/null 2>&1; then
    command -v apt-get >/dev/null 2>&1 || die 'git is required to fetch the release. Install git, then run this again'
    [[ $terminal == true ]] || die 'git is required to fetch the release. Install it with: sudo apt-get install -y git'
    if [[ "$(id -u)" != 0 ]]; then
      command -v sudo >/dev/null 2>&1 || die 'git is required to fetch the release. As root, run: apt-get install -y git'
      sudo=(sudo)
    fi
    printf 'Hive: git is needed to fetch the release. Install it now with "%sapt-get install -y git"? [Y/n] ' "${sudo[*]:+sudo }" >&2
    read -r answer || answer=n
    case "$answer" in
      ''|[Yy]|[Yy][Ee][Ss]) ;;
      *) die 'git was not installed. Install it, then run this again';;
    esac
    "${sudo[@]}" apt-get update >&2 || die 'apt-get update failed'
    "${sudo[@]}" apt-get install -y --no-install-recommends git ca-certificates >&2 || die 'could not install git'
  fi
  for tool in openssl sha256sum sed grep sort; do
    command -v "$tool" >/dev/null 2>&1 || die "$tool is required to verify the release. Install it, then run this again"
  done

  if [[ -z "$version" ]]; then
    command -v curl >/dev/null 2>&1 || die 'curl is required to find the newest release. Install curl, or name a release: --release X.Y.Z'
    release_record=$(curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --connect-timeout 15 --max-time 60 "$index") || release_record=''
    tag=$(grep -o '"tag_name"[[:space:]]*:[[:space:]]*"v[0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*"' <<< "$release_record") || tag=''
    tag=${tag%%$'\n'*}; version=${tag##*\"v}; version=${version%\"}
    [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die 'could not find the newest published release. Try again, or name a release: --release X.Y.Z'
  fi
  [[ ${version%%.*} -ge 2 ]] || die "release $version is not a suite release; name a release from 2.0.0 on"
  if [[ ${version%%.*} -ge 4 ]]; then
    command -v jq >/dev/null 2>&1 || die 'jq is required to verify Hive 4 releases and installation kinds. Install jq, then run this again'
    if [[ -z "$release_record" ]]; then
      command -v curl >/dev/null 2>&1 || die 'curl is required to confirm that a Hive 4 release is published'
      release_record=$(curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --connect-timeout 15 --max-time 60 "${index%/latest}/tags/v$version") || release_record=''
    fi
    jq -es --arg tag "v$version" 'length==1 and (.[0] | .draft==false and .prerelease==false and .tag_name==$tag)' <<< "$release_record" >/dev/null 2>&1 ||
      die "Hive 4 release $version is not a published stable release"
    if [[ -z "$install_kind" ]]; then
      [[ $terminal == true ]] || die 'choose install-ops.sh or install-agents.sh when installing Hive 4 without a terminal'
      printf 'Hive: Choose an installation kind [ops/agents]: ' >&2
      read -r install_kind || die 'no installation kind chosen'
    fi
    case "$install_kind" in
      ops|agents) ;;
      *) die 'choose ops or agents';;
    esac
    # The signed controller handles both guided and saved-config installations. It reads
    # join credentials only after the operator has reviewed the Agent server plan.
    local release_seen=false unattended=false
    local -a install_options=()
    [[ ${1:-} != install ]] || shift
    while (($#)); do
      case "$1" in
        --config)
          [[ -z "$config" && ${2:-} != '' && $2 != --* ]] || die 'pass --config FILE once'
          config=$2; shift 2;;
        --release)
          [[ "$release_seen" == false && ( ${2:-} == latest || ${2:-} == "$version" ) ]] || die 'name the verified release once with --release'
          release_seen=true; shift 2;;
        --non-interactive) unattended=true; install_options+=("$1"); shift;;
        --yes) install_options+=("$1"); shift;;
        *) die 'Hive 4 installers accept only --release, --config, --non-interactive and --yes. Never pass a join token on the command line.';;
      esac
    done
    if [[ -n "$config" ]]; then
      jq -es --arg kind "$install_kind" 'length==1 and .[0].kind==$kind' "$config" >/dev/null 2>&1 ||
        die "this installer requires --config FILE with installation kind $install_kind"
    elif [[ "$terminal" != true || "$unattended" == true ]]; then
      die "without a terminal this installer requires --config FILE with installation kind $install_kind"
    fi
  else
    [[ -z "$install_kind" ]] || die 'Ops and Agent servers require a published Hive 4 release. Use install.sh for earlier releases.'
  fi
  directory=$base/$version

  mkdir -p -- "$base" || die "could not create $base"
  [[ -d "$base" && ! -L "$base" && -O "$base" ]] || die "$base must be a directory of this account, not a symbolic link"
  # The launcher's own release directory is private; a directory you chose keeps its mode.
  if [[ -z "${HIVE_LAUNCHER_DIR:-}" ]]; then chmod 700 -- "$base" || die "could not protect $base"; fi
  if [[ ! -e "$directory" && ! -L "$directory" ]]; then
    say "fetching release $version into $directory"
    staging=$(mktemp -d "$base/.download-XXXXXX") || die "could not write to $base"
    git -c core.hooksPath=/dev/null -c advice.detachedHead=false clone --quiet --depth 1 --single-branch --branch "v$version" "$repository" "$staging" >&2 ||
      die "could not fetch release $version from $repository"
    mv -T -- "$staging" "$directory" || die "could not keep the release in $directory"
    staging=''
  else
    say "using the release already in $directory"
  fi

  # Nothing below is trusted until every check has passed; nothing from the checkout runs before.
  local refusal="Nothing from it was run. Move $directory away and run this again, or see $guide"
  local file head commit status current target found statement first next digest expected body definition
  local -a files=()
  [[ -d "$directory" && ! -L "$directory" && -O "$directory" && -d "$directory/.git" && ! -L "$directory/.git" ]] || die "$directory is not a release checkout of this account. $refusal"
  origin=$(git -C "$directory" remote get-url origin 2>/dev/null) || origin=''
  [[ "$origin" == "$repository" || "$origin" == "$legacy_repository" ]] || die "$directory was not cloned from $repository. $refusal"
  head=$(git -C "$directory" rev-parse HEAD 2>/dev/null) && commit=$(git -C "$directory" rev-parse "refs/tags/v$version^{commit}" 2>/dev/null) && [[ "$head" == "$commit" ]] ||
    die "$directory is not at the tag of release $version. $refusal"
  status=$(git -c core.hooksPath=/dev/null -C "$directory" status --porcelain --untracked-files=all 2>/dev/null) || die "cannot read the state of $directory. $refusal"
  [[ -z "$status" ]] || die "$directory has local changes. $refusal"
  local -a manifests=("releases/$version.json")
  [[ -z "$install_kind" ]] || manifests+=("releases/agents/$version.json")
  local -a required_files=(hive.sh scripts/suite/controller.sh trust/publisher.pub)
  for manifest in "${manifests[@]}"; do required_files+=("$manifest" "$manifest.sig"); done
  if [[ -n "$install_kind" ]]; then
    [[ ! -L "$directory/releases" && -d "$directory/releases/agents" && ! -L "$directory/releases/agents" ]] ||
      die "release $version has no regular Agent server manifest directory. $refusal"
  fi
  for file in "${required_files[@]}"; do
    [[ -f "$directory/$file" && ! -L "$directory/$file" ]] || die "release $version has no regular $file. $refusal"
  done

  # The key that signed this release: the pinned one, or one it handed over to. Each rotation
  # statement names the key it retires and the next one, and must be signed by the key it retires,
  # so a chain that starts at the pinned key cannot be made by anyone else.
  fingerprint() { # PEM_FILE: SHA-256 of the DER public key; fails for anything that is not one
    local value
    value=$(openssl pkey -pubin -in "$1" -outform DER 2>/dev/null | sha256sum | cut -d ' ' -f1) || return 1
    [[ "$value" =~ ^[a-f0-9]{64}$ && "$value" != e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 ]] || return 1
    printf '%s\n' "$value"
  }
  signed() { openssl pkeyutl -verify -pubin -inkey "$1" -rawin -in "$2" -sigfile "$2.sig" >/dev/null 2>&1; }
  key_of() { # STATEMENT FIELD OUTPUT: one PEM public key from a rotation statement
    local text
    text=$(sed -n 's/^[[:space:]]*"'"$2"'"[[:space:]]*:[[:space:]]*"\(-----BEGIN PUBLIC KEY-----\\n[A-Za-z0-9+\/=\\n]*-----END PUBLIC KEY-----\\n\)",\{0,1\}[[:space:]]*$/\1/p' "$1")
    [[ -n "$text" && "$text" != *$'\n'* ]] || return 1
    printf '%b' "$text" > "$3"
  }
  work=$(mktemp -d) || die 'could not create a temporary directory'
  target=$(fingerprint "$directory/trust/publisher.pub") || die "release $version has no readable publisher key. $refusal"
  current=$publisher first=''
  local steps=0
  while [[ "$current" != "$target" ]]; do
    ((steps++ < 16)) || die "the publisher key history of release $version does not end. $refusal"
    found=false
    for statement in "$directory"/trust/rotations/*.json; do
      [[ -f "$statement" && ! -L "$statement" && -f "$statement.sig" && ! -L "$statement.sig" ]] || continue
      key_of "$statement" retiredKey "$work/retired.pub" && [[ "$(fingerprint "$work/retired.pub")" == "$current" ]] || continue
      signed "$work/retired.pub" "$statement" && key_of "$statement" nextKey "$work/next.pub" || continue
      first=$(sed -n 's/^[[:space:]]*"firstRelease"[[:space:]]*:[[:space:]]*"\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)",\{0,1\}[[:space:]]*$/\1/p' "$statement")
      [[ "$first" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] && next=$(fingerprint "$work/next.pub") || continue
      current=$next found=true
      break
    done
    [[ $found == true ]] || die "release $version is signed by a publisher key this script does not know (SHA-256 $target), and no signed rotation leads to it from the key it trusts. If Hive rotated its key, fetch this script again from https://hivemagnus.com/install.sh. $refusal"
  done
  # A key signs only releases from the one its rotation names: an older release keeps its own key.
  if [[ -n "$first" && "$first" != "$version" && "$(printf '%s\n%s\n' "$version" "$first" | sort -V | head -n 1)" == "$version" ]]; then
    die "release $version is older than its publisher key, which signs releases from $first. $refusal"
  fi
  for manifest in "${manifests[@]}"; do
    signed "$directory/trust/publisher.pub" "$directory/$manifest" || die "the manifest of release $version is not signed by the Hive publisher key. $refusal"
  done

  if [[ -n "$install_kind" ]]; then
    local paired_kind
    for manifest in "${manifests[@]}"; do
      paired_kind=ops
      [[ "$manifest" != releases/agents/* ]] || paired_kind=agents
      jq -es --arg version "$version" --arg kind "$paired_kind" 'length==1 and (.[0] | .schema==1 and .version==$version and .kind==$kind)' "$directory/$manifest" >/dev/null ||
        die "the signed manifest $manifest does not name release $version and kind $paired_kind. $refusal"
      [[ "$paired_kind" != "$install_kind" ]] || manifest_path=$manifest
    done
  else
    grep -Eq '^  "version": "'"$version"'",?$' "$directory/releases/$version.json" || die "the signed manifest in release $version is not that release's. $refusal"
  fi

  # The signed manifest pins the controller: the files controller.sh lists, read as text, never run.
  definition=$(sed -n '/^hive_runtime_files() {$/,/^}$/p' "$directory/scripts/suite/controller.sh")
  [[ "$definition" == "hive_runtime_files() {"$'\n'"  printf '%s\\n' "* && "$definition" == *$'\n}' ]] || die "release $version lists its controller files in a form this script cannot read. $refusal"
  body=${definition#"hive_runtime_files() {"$'\n'"  printf '%s\\n' "}
  body=${body%$'\n}'}; body=${body//$'\\\n'/ }; body=${body//$'\n'/ }
  read -r -a files <<< "$body"
  [[ " ${files[*]} " == *' hive.sh '* && " ${files[*]} " == *' scripts/suite/controller.sh '* ]] || die "release $version does not list its own controller. $refusal"
  for file in "${files[@]}"; do
    [[ "$file" =~ ^[A-Za-z0-9][A-Za-z0-9._/-]*$ && "/$file/" != *'/../'* && -f "$directory/$file" && ! -L "$directory/$file" ]] || die "release $version lists an unsafe controller file. $refusal"
  done
  digest=$( (cd -- "$directory" && for file in "${files[@]}"; do sha256sum --zero -- "$file" || exit 1; done) | sha256sum | cut -d ' ' -f1) || digest=''
  for manifest in "${manifests[@]}"; do
    if [[ -n "$install_kind" ]]; then
      expected=$(jq -er '.controllerSHA256 | strings | select(test("^[a-f0-9]{64}$"))' "$directory/$manifest") || expected=''
    else
      expected=$(grep -o '"controllerSHA256"[[:space:]]*:[[:space:]]*"[a-f0-9]\{64\}"' "$directory/$manifest") || expected=''
      [[ -n "$expected" && "$expected" != *$'\n'* ]] || die "the manifest of release $version pins no controller. $refusal"
      expected=${expected%\"}; expected=${expected##*\"}
    fi
    [[ -n "$expected" && "$expected" != *$'\n'* ]] || die "the manifest $manifest pins no controller. $refusal"
    [[ "$digest" == "$expected" ]] || die "the controller in $directory is not the one release $version signed in $manifest. $refusal"
  done
  rm -rf -- "$work"; work=''

  # Use the version just verified. Older signed controllers otherwise resolve latest again
  # through the former repository and reject a checkout created with the canonical origin.
  if ((release_position >= 0)); then arguments[release_position]=$version; fi
  # The working directory stays yours: hive.sh resolves relative paths, such as --config, from it.
  if [[ -n "$install_kind" ]]; then
    say "starting the verified $install_kind installer for release $version"
    if [[ -z "$config" ]]; then
      exec bash "$directory/hive.sh" install --kind "$install_kind" --release "$version" "${install_options[@]}"
    fi
    exec bash "$directory/hive.sh" install --config "$config" --release "$version" --manifest "$directory/$manifest_path" \
      --signature "$directory/$manifest_path.sig" --trust-key "$directory/trust/publisher.pub" "${install_options[@]}"
  fi
  say "verified release $version; starting $directory/hive.sh ${arguments[*]}"
  exec bash "$directory/hive.sh" "${arguments[@]}"
}

main "$@"; exit
