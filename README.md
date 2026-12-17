# Staff register

This repository contains the staff register of the WorldPort role-play world. The players use The Airline Simulator (TAS) for this world. The register keeps the airlines, their ratings for realism, and the Clipper tiers of the players.

- The dashboard: https://johnben-net.github.io/wp-tas-global-management/
- The contents and the operation of the register: `docs/SPEC.md`
- The decisions of the owner: `docs/DECISIONS.md`

## Sources of the data

These are the credits of all sources of the data about the real world. `world/sources.json` gives the contents of each source.

<!-- credits -->

- [© OpenStreetMap contributors. The license ODbL 1.0 applies to these gates and stands.](https://www.openstreetmap.org/copyright)
- [Adapted from Statistics Canada, Table 23-10-0296-01, 2025. This does not constitute an endorsement by Statistics Canada of this product.](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2310029601)
- [Airport Coordination Limited, the capacity documents of the airports.](https://www.acl-uk.org/airport-info/)
- [Bureau of Infrastructure and Transport Research Economics, Airport Traffic Data. CC BY 3.0 AU.](https://data.gov.au/data/dataset/airport-traffic-data)
- [China Daily, 2025-04-17.](https://cn.chinadaily.com.cn/a/202504/17/WS6800bddba310e29a7c4a9cfe.html)
- [Civil Aviation Administration of China, airport data for 2025.](https://www.caac.gov.cn/)
- [Civil Aviation Administration of China.](https://www.caac.gov.cn/XXGK/XXGK/ZFGW/201602/t20160224_29140.html)
- [Department for Transport, AVI0102. This contains public sector information licensed under the Open Government Licence v3.0.](https://www.gov.uk/government/statistical-data-sets/aviation-statistics-data-tables-avi)
- [Edmonton International Airport, the map of the terminal.](https://flyyeg.com/services/terminal-map/)
- [Eurostat, avia_tf_apal. The register calculated the daily averages from this data. Eurostat has no responsibility for the results.](https://ec.europa.eu/eurostat/databrowser/view/avia_tf_apal/)
- [Federal Aviation Administration, 2025 Terminal Area Forecast. This data is in the public domain.](https://www.faa.gov/data_research/aviation/taf)
- [General Directorate of State Airports Authority of Türkiye, coordinated airports.](https://www.dhmi.gov.tr/Documents/TURKISH%20COORDINATED%20AIRPORTS%20CAPACITY%20PARAMETERS.pdf)
- [Guangming Daily, 2023-07-19.](https://m.gmw.cn/2023-07/19/content_1303445758.htm)
- [Made with Natural Earth. This data is in the public domain.](https://www.naturalearthdata.com/)
- [NetEase, an article about Tianjin Airport, 2024-12-15.](https://www.163.com/dy/article/JJFIESV10552C5PL.html)
- [OurAirports. This data is in the public domain.](https://ourairports.com/data/)
- [State-owned Assets Supervision and Administration Commission of Liaoning.](https://gzw.ln.gov.cn/gzw/xxgk/sj/sqsj/0E6C9672DBD1439286EBE1E57FC7E03F/index.shtml)
- [Wikipedia in Chinese, the pages about these airports.](https://zh.wikipedia.org/)
- [Wikipedia, the list of aircraft type designators.](https://en.wikipedia.org/wiki/List_of_aircraft_type_designators)
- [Wikipedia, the pages about these airports.](https://en.wikipedia.org/)
- [World Bank, World Development Indicators, IS.AIR.DPRT, from the International Civil Aviation Organization. CC BY 4.0.](https://data.worldbank.org/indicator/IS.AIR.DPRT)
- [Xinhua, 2026-09-16.](https://www.news.cn/20260916/037450e2229845fa9aaddb57ce53246f/c.html)

<!-- end of credits -->

## License

The license of the code, the tables in `tables/`, and the documents is [AGPL-3.0-only](LICENSE).

This license does not apply to these items:

- **Data from other sources:** The conditions of each source apply to its data.
- **Data from OpenStreetMap:** The files `world/map-gates.json` and `world/map-stands.json` contain data from OpenStreetMap, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Their license is the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- **Answers of the players:** The records contain texts that the players wrote about their airlines.
