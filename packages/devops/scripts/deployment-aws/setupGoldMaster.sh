#!/usr/bin/env bash
# setupGoldMaster.sh is used by EC2 Image Builder to pre-bake a Tupaia AMI. To deploy changes:
#
#   1. Upload the latest version Amazon S3 → Buckets → tupaia_devops.
#   2. Optionally, go to EC2 Image Builder → Image pipelines → Tupaia Gold Master and run the
#      pipeline. Left alone, this will happen automatically according to the image pipeline’s build
#      schedule. Do this step if you need changes to take effect immediately.
#
# REMARKS
#   - The version of setup.sh invoked by this script is always from the default branch.
#   - The repo is cloned using a read-only deploy key from AWS Systems Manager Parameter Store. The
#     build instance needs the AWS CLI, and its role needs ssm:GetParameter on the parameter.
#   - This script runs before the repo exists, so it can’t use gitWithDeployKey.sh. Keep the two in
#     sync.
#
# SEE ALSO
#   packages/devops/scripts/deployment-aws/gitWithDeployKey.sh

set -e

# Pin GitHub’s SSH host keys, so that Git can verify it’s talking to GitHub without prompting.
# These are published at https://api.github.com/meta (see `gh api meta --jq '.ssh_keys[]'`).
sudo tee -a /etc/ssh/ssh_known_hosts >/dev/null <<'EOF'
github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl
github.com ecdsa-sha2-nistp256 AAAAE2VjZHNhLXNoYTItbmlzdHAyNTYAAAAIbmlzdHAyNTYAAABBBEmKSENjQEezOmxkZMy7opKgwFB9nkt5YRrYMjNuG5N87uRgg6CLrbo5wAdT/y6v0mKV0U2w0WZ2YB/++Tpockg=
github.com ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQCj7ndNxQowgcQnjshcLrqPEiiphnt+VTTvDP6mHBL9j1aNUkY4Ue1gvwnGLVlOhGeYrnZaMgRK6+PKCUXaDbC7qtbW8gIkhL7aGCsOr/C56SJMy/BCZfxd1nWzAOxSDPgVsmerOBYfNqltV9/hWCqBywINIR+5dIg6JTJ72pcEpEjcYgXkE2YEFXV1JHnsKgbLWNlhScqb2UmyRkQyytRLtL+38TGxkxCflmO+5Z8CSSNY7GidjMIZ7Q4zMjA2n1nGrlTDkzwDCsw+wqFPGQA179cnfGWOWRVruj16z6XyvxvjJwbz0wQZ75XK5tKSb7FNyeIEs4TT4jk+S4dhPeAUC5y+bDYirYgM4GC7uEnztnZyaVWQ7B381AK4Qdrwt51ZqExKbQpTUNn+EjqoTwvqNj4kqx5QUCI0ThS/YkOxJCXmPUWZbhjpCg56i+2aB6CmK2JGhn57K5mj0MNdBXA4/WnwH6XoPWJzK5Nyu2zB3nAZp+S5hpQs+p1vN1/wsjk=
EOF

# Clone our repo. The deploy key is held in a throwaway ssh-agent and never written to disk, so it
# isn’t baked into the AMI. The origin remote is left as the HTTPS URL (see gitWithDeployKey.sh).
cd /home/ubuntu
sudo -Hu ubuntu bash -c '
  set -e -o pipefail

  eval "$(ssh-agent -s)" >/dev/null
  trap "ssh-agent -k >/dev/null" EXIT

  aws ssm get-parameter \
    --region ap-southeast-2 \
    --name TUPAIA_GITHUB_DEPLOY_KEY \
    --no-paginate \
    --output text \
    --query Parameter.Value \
    --with-decryption |
    ssh-add -q -

  GIT_SSH_COMMAND="ssh -o BatchMode=yes -o StrictHostKeyChecking=yes" \
    git -c url.git@github.com:beyondessential/tupaia.git.insteadOf=https://github.com/beyondessential/tupaia.git \
    clone https://github.com/beyondessential/tupaia.git
'

sudo -Hu ubuntu /home/ubuntu/tupaia/packages/devops/scripts/deployment-common/setup.sh
