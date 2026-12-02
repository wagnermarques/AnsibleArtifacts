# Project Rules: FZLBPMS

## Apache Karaf & OSGi Bundles Mandatory Rule
Whenever modifying Java OSGi Camel bundles (`src-projects/karaf_bundles/blueprint-osgi-camel-bundles/`), Blueprint XMLs (`blueprint-xmls-bundles/`), or Karaf configuration (`containers/fzl-karaf-camel-integration/custom_karaf_etc/`):
- Explicitly evaluate and inform the user whether Apache Karaf redeployment is required (`Deploy no Karaf: NECESSÁRIO` vs `NÃO NECESSÁRIO`).
- Build Java bundles with `mvn clean install` and copy hot-deploy XMLs to `src-projects/karaf_deploy_dir/`.
