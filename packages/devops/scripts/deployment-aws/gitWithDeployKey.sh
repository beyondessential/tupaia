#!/usr/bin/env bash
# Runs a Git command with the Tupaia repo’s read-only deploy key loaded, so that it can reach GitHub
# even if the repo isn’t public. Arguments are passed straight through to Git.
#
# EXAMPLE USAGE
#   path/to/gitWithDeployKey.sh fetch --all --prune
#
# HOW IT WORKS
#   - The private key is piped from AWS Systems Manager Parameter Store into a throwaway ssh-agent,
#     which is killed when this script exits. The key is never written to disk.
#   - The origin remote stays as the HTTPS URL, and is rewritten to SSH for this command only. This
#     matters because the pg-mv-fast-refresh submodule has a relative URL, which resolves against
#     origin. The deploy key can’t read that repo, so it has to keep resolving to HTTPS.
#
# REMARKS
#   - GitHub’s SSH host keys must be in the known hosts file. setupGoldMaster.sh adds them to
#     /etc/ssh/ssh_known_hosts.
#   - startupTupaia.sh calls this script before it has fetched the latest code, so the version it
#     invokes is the one baked into the AMI (from the default branch).
#
# SEE ALSO
#   packages/devops/scripts/deployment-aws/setupGoldMaster.sh

set -e +x
set -o pipefail

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" &>/dev/null && pwd)
tupaia_dir=$script_dir/../../../..

if ! "$tupaia_dir"/scripts/bash/requireCommands.sh aws git ssh-add ssh-agent; then
	exit 1
fi

deploy_key_param_name=TUPAIA_GITHUB_DEPLOY_KEY
repo_https=https://github.com/beyondessential/tupaia.git
repo_ssh=git@github.com:beyondessential/tupaia.git

eval "$(ssh-agent -s)" >/dev/null
trap 'ssh-agent -k >/dev/null' EXIT

# Piped rather than captured, because $(…) would strip the trailing newline the key needs
"$script_dir"/fetchParameterStoreValue.sh "$deploy_key_param_name" | ssh-add -q -

GIT_SSH_COMMAND='ssh -o BatchMode=yes -o StrictHostKeyChecking=yes' \
	git -c "url.$repo_ssh.insteadOf=$repo_https" "$@"
