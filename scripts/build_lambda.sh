#!/usr/bin/env bash
# Packages the FastAPI backend as backend/lambda.zip for AWS Lambda (python3.12, x86_64).
set -euo pipefail
cd "$(dirname "$0")/../backend"
rm -rf build lambda.zip
mkdir build
python -m pip install -r requirements.txt -t build --quiet \
  --platform manylinux2014_x86_64 --platform manylinux_2_17_x86_64 \
  --python-version 3.12 --implementation cp --abi cp312 --only-binary=:all:
cp -r app build/
(cd build && zip -qr ../lambda.zip . -x "*__pycache__*")
echo "Built backend/lambda.zip"
