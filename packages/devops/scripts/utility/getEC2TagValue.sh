#!/usr/bin/env bash
# When run within an EC2 instance, given the name of a tag, prints the value of that tag. If no
# value is found, prints `None` (sans-backticks).
#
# REMARKS
#   - getEC2TagValue.sh is a dependency of startupTupaia.sh, which is packaged into the code for the
#     ‘deployment’ Lambda function.
#   - The version of getEC2TagValue.sh invoked by startupTupaia.sh is always from the default
#     branch. (The code in that script responsible for fetching new code from version control
#     depends on instance tags fetched with getEC2TagValue.sh.)
#
#   To deploy changes to getEC2TagValue.sh that need to be “seen” by the startup script:
#
#   1. Merge code change into the default branch (dev).
#   2. Go to EC2 Image Builder → Image pipelines → Tupaia Gold Master and run the pipeline. (This
#      affects ALL deployments, including production. Ensure the code change is backward-
#      compatible.)
set -e

if (($# != 1)); then
  script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" &>/dev/null && pwd)
  source "$script_dir"/../../../../scripts/bash/ansiControlSequences.sh
  this_script=$(basename "${BASH_SOURCE[0]}")
  {
    echo -en "${BOLD}${RED}Usage error.${RESET} "
    echo -e "${BOLD}$this_script${RESET} expects 1 argument, but got $#. Example usage:"
    echo
    echo -e "  ${GREEN}path/to/$this_script ${BLUE}DeploymentName${RESET}"
  } >&2
  exit 2
fi

tag_name=$1
instance_id=$(ec2metadata --instance-id)

aws ec2 describe-tags \
  --filters "Name=resource-id,Values=$instance_id" "Name=key,Values=$tag_name" \
  --no-cli-pager \
  --query 'Tags[0].Value' \
  --output 'text'
