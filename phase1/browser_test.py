import os, sys
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
root=Path(__file__).resolve().parents[1]
temp=root/'Metadata'/'browser_tmp'; temp.mkdir(exist_ok=True)
os.environ['TMP']=os.environ['TEMP']=str(temp)
driver_path=next((Path.home()/'.cache'/'selenium'/'chromedriver').rglob('chromedriver.exe'))
options=webdriver.ChromeOptions()
for arg in ('--headless=new','--no-sandbox','--disable-gpu','--disable-crash-reporter',f'--user-data-dir={root / "Metadata" / "chrome_test"}'):
 options.add_argument(arg)
browser=webdriver.Chrome(service=Service(str(driver_path)),options=options)
try:
 browser.get('http://127.0.0.1:8765/#archive')
 WebDriverWait(browser,30).until(lambda d: len(d.find_elements(By.CSS_SELECTOR,'.photo'))>0)
 print('Collage cards:',len(browser.find_elements(By.CSS_SELECTOR,'.photo')))
 browser.find_element(By.CSS_SELECTOR,'[data-inspect]').click()
 assert browser.find_element(By.CSS_SELECTOR,'dialog').is_displayed()
 browser.find_element(By.ID,'closeModal').click()
 browser.find_element(By.CSS_SELECTOR,'nav [data-page="agents"]').click()
 assert len(browser.find_elements(By.CSS_SELECTOR,'.agent-tile'))==4
 browser.find_element(By.CSS_SELECTOR,'nav [data-page="atlas"]').click()
 assert browser.find_element(By.ID,'world').is_displayed()
 browser.find_element(By.ID,'start').click()
 WebDriverWait(browser,10).until(lambda d: len(d.find_elements(By.CSS_SELECTOR,'[data-decision]'))>0)
 for i in range(6):
  WebDriverWait(browser,10).until(lambda d: len(d.find_elements(By.CSS_SELECTOR,'[data-decision]'))>0)
  browser.find_element(By.CSS_SELECTOR,'[data-decision="compromise"]').click()
 browser.find_element(By.ID,'generate').click()
 assert browser.find_element(By.ID,'world').is_displayed()
 browser.save_screenshot(str(root/'Metadata'/'phase2_browser.png'))
 print('Browser workflow passed through collage, inspection, agents, atlas, six rounds and architecture.')
finally: browser.quit()
