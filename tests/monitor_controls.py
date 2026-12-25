"""Activate the same monitor button in legacy direct navigation or V2.7's native disclosure."""
def click_control(page, selector, **kwargs):
    button = page.locator(selector).first
    if button.evaluate("el => !!el.closest('#moreMonitors:not([open]) #monitorChoices')"):
        page.locator('#monitorMoreToggle').click()
    button.click(**kwargs)
