# Run the RupeeWise 1 backend on AWS

> **You do not need this for RupeeWise 2**, which works on the phone alone. See the [README](../README.md) to install it. This guide goes with the version 1 app at commit `f66498e`.

This puts the backend on AWS Lambda in your own AWS account and installs the app on your Android phone. Your data stays in Neon.

## What it costs

About $0 a month for one person.

| Part | Free allowance |
| --- | --- |
| [Lambda](https://aws.amazon.com/lambda/pricing/) | 1 million requests and 400,000 GB-seconds a month (about 111 hours of running time at this size) |
| [Logs](https://aws.amazon.com/cloudwatch/pricing/) | 5 GB; ours are deleted after 14 days |
| [Budget email](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/) | Free |
| Storage for the uploaded package (28 MB) | None assumed; well under 1 cent a month |

The budget emails you when a month's charges pass $0.10 and again at $1. It warns you; it does not stop anything.

**If your AWS account is on the free plan,** [AWS closes it](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html) 6 months after you opened it, or when your credits run out if that is sooner. Upgrade to the paid plan before then to keep the backend running. The allowances above still apply after upgrading. Your data is in Neon, so it is safe either way.

## 1. Prepare the database and the package

On your computer, with `backend/.env` already working:

```bash
cd backend
source .venv/bin/activate
pip install -r requirements-dev.txt
PYTHONPATH= alembic upgrade head   # adds the table that counts login attempts
deploy/build.sh                    # makes deploy/build/rupeewise-lambda.zip
```

The package contains no passwords.

## 2. Put it on AWS

Use [CloudShell in Singapore](https://ap-southeast-1.console.aws.amazon.com/cloudshell/home?region=ap-southeast-1), the region your Neon database is in. It is a terminal in your browser that is already signed in, so no AWS keys are needed on your computer.

1. Choose **Actions > Upload file** and pick `backend/deploy/build/rupeewise-lambda.zip`.
2. Run:

   ```bash
   openssl rand -base64 48    # copy the result: this is your JwtSecretKey
   mkdir -p rupeewise && unzip -qo rupeewise-lambda.zip -d rupeewise && cd rupeewise
   sam deploy --guided --stack-name rupeewise --region ap-southeast-1
   ```

3. Answer the questions. Press Enter for any that are not listed here.

   | Question | Answer |
   | --- | --- |
   | `DatabaseUrl` | Neon's pooled connection string, from Neon's **Connect** button. It stays hidden as you paste. |
   | `JwtSecretKey` | The text you copied. It stays hidden too. |
   | `AlertEmail` | Your email address |
   | `AllowRegistration` | Enter for `false` if you already have a RupeeWise account in this database, otherwise `true` |
   | `GeminiApiKey` | The `GEMINI_API_KEY` from your `backend/.env`, for the bill scanner. It stays hidden. Press Enter to leave the scanner off. |
   | `Api Function Url has no authentication. Is this okay?` | `y`. Your phone has no AWS login; RupeeWise checks its own. |

4. When it finishes it prints **ApiUrl**. Open that address with `health` added to the end. `{"status":"ok"}` means the backend and database are working.

If you chose `true`, create your account once the app is on your phone (section 3), then close sign-ups:

```bash
cd ~/rupeewise && sam deploy --parameter-overrides AllowRegistration=false --save-params
```

## 3. Install the app on your phone

You need a free [Expo account](https://expo.dev/signup). Expo builds the app on its servers.

```bash
cd frontend
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value YOUR-API-URL --environment preview --visibility plaintext
npx eas-cli@latest build -p android --profile phone
```

Let Expo create the signing key when it asks. When the build finishes, open its link on your phone and install the APK. Android asks you to allow installs from your browser.

`init` adds a project id to `app.json`. Commit it.

## Updating later

- **Backend:** repeat step 1, upload the new zip, then run `rm -rf ~/rupeewise/api && unzip -qo ~/rupeewise-lambda.zip -d ~/rupeewise && cd ~/rupeewise && sam deploy`. It remembers your earlier answers. If CloudShell says the file already exists, delete it first with `rm ~/rupeewise-lambda.zip`.
- **App:** run the `build` command again and install the new APK over the old one.

CloudShell deletes its files after 120 days without use. The backend keeps running, but you would need the `--guided` command again for the next update. Use the same `JwtSecretKey`, or simply log in again.

## Removing it

In CloudShell, run `sam delete --stack-name rupeewise --region ap-southeast-1`. This removes the backend and the budget, and leaves your data in Neon.

## How it is protected

- The address is public, but everything except `/health`, login and sign-up needs a login.
- Sign-ups are closed unless `AllowRegistration` is `true`.
- After 5 failed logins for one email from one internet address, further tries from there are refused for up to 15 minutes. Across all addresses the limit is 30.
- Your Neon connection string, `JwtSecretKey` and `GeminiApiKey` are kept as encrypted settings on the function. Anyone who can sign in to your AWS account can read them, so turn on two-step sign-in (MFA) for it.
