# Publishing on the Chrome Web Store

The store is separate from the releases on GitHub: nothing here happens by itself.

## The first time

1. Release the version on GitHub, as in [RELEASING.md](../RELEASING.md). The privacy policy must be on `main`, or its link does not work.
2. Turn on 2-Step Verification in the Google account that will publish.
3. Open the [developer dashboard](https://chrome.google.com/webstore/devconsole), accept the agreement and pay the registration, once.
4. In the account page, write the name of the publisher and a contact email, verify it, and declare whether you are a trader. The name and the email can be visible to everyone, so consider an address made for this.
5. Choose **New item** and upload `SplitViewNavigator-<version>.zip` from the [last release](https://github.com/ngshya/SplitViewNavigator/releases/latest).
6. Fill in the pages with the texts and images in [LISTING.md](LISTING.md).
7. In the distribution page choose free, all regions, and the visibility. **Unlisted** is a good first step: only who has the link sees it.
8. Submit for review.

## Each new version

1. Release it on GitHub: the store refuses a zip whose version is not higher than the last one.
2. Upload the new zip in the **Package** page of the item, and submit.
3. If permissions or data change, update [LISTING.md](LISTING.md) and [PRIVACY.md](../../PRIVACY.md) before.

Brave installs extensions from the same store, so nothing else is needed for it.

## The images

The screenshots show the real extension in Chromium. The background, the titles, the
pointers and the enlarged details were added after. They contain parts of these pages:

- Wikipedia, articles "Venice" and "Aurora", text under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/);
- the photo [Venezia aerial view](https://commons.wikimedia.org/wiki/File:Venezia_aerial_view.jpg) by kallerna, under CC BY-SA 4.0;
- small parts of the photos of the article "Aurora": [Flames in the sky](https://commons.wikimedia.org/wiki/File:Flames_in_the_sky.jpg) by AstroAnthony, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [G5 aurora over Tuntorp](https://commons.wikimedia.org/wiki/File:G5_aurora_over_Tuntorp,_Lysekil_Municipality_15.jpg) by W.carter, under CC BY-SA 4.0, and two in the public domain;
- maps of [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors;
- MDN Web Docs, "CSS grid layout" by Mozilla contributors, under [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/).

The images that show these pages are not under the license of the code. Names and
logos belong to their owners, who have no part in this project.
