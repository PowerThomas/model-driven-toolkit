The scheduled platform watch found something to review.

## Could not be checked

- https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-navigation/navigateto (fetch failed)
- https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-app-sidepanes (fetch failed)
- https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-app-appsidepane (fetch failed)
- https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-utility/showprogressindicator (fetch failed)
- https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-utility/closeprogressindicator (fetch failed)
- https://learn.microsoft.com/en-us/power-apps/developer/component-framework/reference/navigation (fetch failed)
- https://learn.microsoft.com/en-us/power-apps/developer/component-framework/reference/utility (fetch failed)
- https://learn.microsoft.com/en-us/power-apps/developer/component-framework/limitations (fetch failed)
- https://learn.microsoft.com/en-us/power-apps/maker/model-driven-apps/page-powerfx-in-model-app (fetch failed)
- https://learn.microsoft.com/en-us/power-platform/power-fx/reference/function-download (fetch failed)

## What to do

1. Read the change and test the affected control in a non-production app.
2. Fix `core/host/platform-access.ts` if access changed. No other file touches the platform.
3. Run `npm run watch:accept` and commit the new baseline to confirm the review.
