#!/usr/bin/env bash
set -e

dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" &>/dev/null && pwd)
tupaia_dir=$dir/../../../..
home_dir=/home/ubuntu
config_dir=$home_dir/tupaia/packages/devops/configs
template_dir=$config_dir/nginx-template

default_frontend=tupaia-web
domain=tupaia.org
port=80
https_config_file=$template_dir/https-config-non-ssl.snippet

main() {
  local domain_prefix=
  local subdomain_prefix=
  if [[ $DEPLOYMENT_NAME != production ]]; then
    domain_prefix="$DEPLOYMENT_NAME."
    subdomain_prefix="$DEPLOYMENT_NAME-"
  fi

  # Build servers.conf from template, and copy it to proper nginx location
  sed -e "/__HTTPS_CONFIG__/r $https_config_file" -e "s/__HTTPS_CONFIG__//g" "$template_dir/servers.template.conf" >"$home_dir/servers.conf"
  sed -i "s/__DEFAULT_FRONTEND__/$default_frontend/g" "$home_dir/servers.conf"
  sed -i "s/__DOMAIN_PREFIX__/$domain_prefix/g" "$home_dir/servers.conf"
  sed -i "s/__SUBDOMAIN_PREFIX__/$subdomain_prefix/g" "$home_dir/servers.conf"
  sed -i "s/__DOMAIN__/$domain/g" "$home_dir/servers.conf"
  sed -i "s/__PORT__/$port/g" "$home_dir/servers.conf"

  sudo cp "$config_dir/nginx.conf" /etc/nginx/nginx.conf
  sudo cp "$home_dir/servers.conf" /etc/nginx/conf.d/servers.conf

  rm -- "$home_dir/servers.conf"

  cp "$tupaia_dir/packages/devops/misc/error_page.html" "$tupaia_dir/error_page.html"
}

service nginx stop
main
service nginx start
