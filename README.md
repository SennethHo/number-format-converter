# Number Format Converter — iPhone PWA

This is a mobile-first converter that can be installed on an iPhone home screen and used offline.

## Conversion rules

Normal input:

```text
3220 10 10 10
```

Output:

```text
3220#10#10
**3220#10
```

If the third value is missing, only the first output line is generated.

ABCDE input:

```text
3220 10ABCDE
```

Output:

```text
3220**#10#10#10#10#10
```

Ibox input:

```text
1911 B5 (ibox)
```

Output:

```text
**1911#5
```

These ibox variations are accepted:

```text
1911 B5(ibox)
1911 B5 (ibox)
```

A-E input:

```text
6182 3A 3B 3C 3D 3E
```

Output:

```text
6182**#3#3#3#3#3
```

## Validation

- The leading number must contain exactly four digits. Leading zeroes are preserved.
- Every first, second, third, ABCDE, ibox, or labeled A-E value must be numeric and no greater than 10.
- Invalid input produces a message identifying the exact line.
- If any line is invalid, no partial output is produced.

## Publish free with GitHub Pages

1. Sign in to GitHub and create a new repository named `number-format-converter`.
2. Set the repository to **Public** and create it.
3. Extract this ZIP file.
4. In the GitHub repository, select **Add file > Upload files**.
5. Upload the **contents inside** the `NumberConverterPWA` folder. `index.html` must be at the repository root, not inside another folder.
6. Commit the uploaded files to the `main` branch.
7. Open **Settings > Pages**.
8. Under **Build and deployment**, choose **Deploy from a branch**.
9. Select branch **main**, folder **/(root)**, and then select **Save**.
10. Wait a few minutes. GitHub will show the website address, normally:

```text
https://YOUR-USERNAME.github.io/number-format-converter/
```

## Install on iPhone

1. Open the published address in Safari.
2. Tap the Share button.
3. Select **Add to Home Screen**.
4. If shown, enable **Open as Web App**.
5. Tap **Add**.

After the first successful load, the app files are cached for offline use. The converter processes all input locally and does not transmit or store the entered values.
