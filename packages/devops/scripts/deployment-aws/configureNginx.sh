#!/bin/bash -e

DIR=$(dirname "$0")
TUPAIA_DIR=$DIR/../../../..
HOME_DIR=/home/ubuntu
CONFIG_DIR=$HOME_DIR/tupaia/packages/devops/configs
TEMPLATE_DIR=$CONFIG_DIR/nginx-template

DEFAULT_FRONTEND=tupaia-web
DOMAIN=tupaia.org
PORT=80
HTTPS_CONFIG_FILE=$TEMPLATE_DIR/https-config-non-ssl.snippet

# Stop nginx
service nginx stop

if [[ $DEPLOYMENT_NAME == "production" ]]; then
  DOMAIN_PREFIX=""
  SUBDOMAIN_PREFIX=""
else
  DOMAIN_PREFIX="$DEPLOYMENT_NAME."
  SUBDOMAIN_PREFIX="$DEPLOYMENT_NAME-"
fi

# Build servers.conf from template, and copy it to proper nginx location
sed -e "/__HTTPS_CONFIG__/r $HTTPS_CONFIG_FILE" -e "s/__HTTPS_CONFIG__//g" $TEMPLATE_DIR/servers.template.conf > $HOME_DIR/servers.conf
sed -i "s/__DEFAULT_FRONTEND__/$DEFAULT_FRONTEND/g" $HOME_DIR/servers.conf
sed -i "s/__DOMAIN_PREFIX__/$DOMAIN_PREFIX/g" $HOME_DIR/servers.conf
sed -i "s/__SUBDOMAIN_PREFIX__/$SUBDOMAIN_PREFIX/g" $HOME_DIR/servers.conf
sed -i "s/__DOMAIN__/$DOMAIN/g" $HOME_DIR/servers.conf
sed -i "s/__PORT__/$PORT/g" $HOME_DIR/servers.conf

sudo cp $CONFIG_DIR/nginx.conf /etc/nginx/nginx.conf
sudo cp $HOME_DIR/servers.conf /etc/nginx/conf.d/servers.conf

rm $HOME_DIR/servers.conf

cp ${TUPAIA_DIR}/packages/devops/misc/error_page.html ${TUPAIA_DIR}/error_page.html

# Restart nginx
service nginx start
