#!/usr/bin/env bash
# Asserts that all of the passed arguments are set as environment variables. On success, exits with
# code 0 and outputs nothing. On failure, prints a summary of which variables are set, and which are
# missing.
#
# REMARKS
#   - This script runs as a child process, so only sees exported variables.
#   - A variable set to the empty string counts as set.
#
# EXAMPLE USAGE
#   if ! path/to/checkRequiredEnvVars.sh DEPLOYMENT_NAME DOMAIN GIT_BRANCH; then
#     exit 1
#   fi
#
# EXAMPLE OUTPUT
#   ✓  DEPLOYMENT_NAME  is set
#   ×  DOMAIN           is missing
#   ✓  GIT_BRANCH       is set

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" &>/dev/null && pwd)
. "$script_dir/ansiControlSequences.sh"

if (($# == 0)); then
    this_script=$(basename "${BASH_SOURCE[0]}")
    echo -en "${BOLD}${YELLOW}Missing arguments.${RESET} " >&2
    echo -e "${BOLD}$this_script${RESET} was called with no arguments, which does nothing. Example usage:" >&2
    echo >&2
    echo -e "  ${GREEN}path/to/$this_script ${BLUE}DEPLOYMENT_NAME DOMAIN GIT_BRANCH${RESET}" >&2
    exit 2
fi

readarray -t required < <(printf '%s\n' "$@" | sort)

declare -i any_missing=0
for varname in "${required[@]}"; do
    if [[ ! -v $varname ]]; then
        any_missing=1
        break
    fi
done

# Short-circuit with silent output on success
if ((any_missing == 0)); then
    exit 0
fi

# Subsequent outputs to stderr
exec 1>&2

summary='' # Table in CSV format
for varname in "${required[@]}"; do
    if [[ -v $varname ]]; then
        summary+="${BOLD}${GREEN}✓${RESET},"
        summary+="${BOLD}${varname}${RESET},"
        summary+="${GREEN}is set${RESET}\n"
    else
        summary+="${BOLD}${RED}×${RESET},"
        summary+="${BOLD}${varname}${RESET},"
        summary+="${RED}is missing${RESET}\n"
    fi
done

echo -e "${BOLD}${RED}Missing environment variables.${RESET} These variables are required:"
echo
echo -e "$summary" |
    column -t -s , | # Pretty print CSV as table
    sed 's/^/  /'    # Indent by two wordspaces

exit 1
