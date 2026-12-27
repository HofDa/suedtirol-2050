#!/bin/sh
# Collects what the website needs in _site/. The classroom server and the tools stay out.
set -e
cd "$(dirname "$0")/.."
rm -rf _site && mkdir _site
cp -r ./*.html css js data demo img vendor welten _site/
