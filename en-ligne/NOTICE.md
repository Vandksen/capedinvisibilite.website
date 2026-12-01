# Avis sur les données de tiers

Le code de Cape d'invisibilité est distribué sous licence MIT (voir `LICENSE`).

L'application embarque aussi des listes de mots tirées de sources extérieures, et sa version
navigateur des bibliothèques tierces (voir plus bas). Elles sont
livrées comme fichiers de données séparés, dans `engine/references/`, et restent
sous leur propre licence. Aucune ne contient de donnée personnelle ni de donnée client.

## Lexique 3.83

- Fichiers concernés : `francais.txt` et `mots-outils.txt`.
- Source : Lexique 3.83, http://www.lexique.org
- Auteurs : Boris New, Christophe Pallier, Marc Brysbaert et Ludovic Ferrand. Référence :
  New, B., Pallier, C., Brysbaert, M. et Ferrand, L. (2004). Lexique 2 : A new French lexical
  database. *Behavior Research Methods, Instruments, & Computers*, 36(3), 516-524.
- Licence : Creative Commons Attribution - Partage dans les mêmes conditions 4.0 International
  (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/deed.fr
- Modifications : seules les formes écrites sont reprises, réduites en minuscules sans accents
  et dédoublonnées ; `mots-outils.txt` ne garde que les articles, pronoms, prépositions et
  conjonctions, plus quelques titres de civilité.
- Ces deux fichiers sont redistribués sous la même licence CC BY-SA 4.0. Vous pouvez les
  réutiliser et les modifier aux conditions de cette licence, en citant la source.

## INSEE

- Fichiers concernés : `prenoms.txt` et `noms-de-famille.txt`.
- Sources : INSEE, fichier des prénoms (état civil, édition 2022) et fichier des noms de famille
  (naissances de 1891 à 2000), https://www.insee.fr
- Licence : Licence Ouverte 2.0 (Etalab), https://www.etalab.gouv.fr/licence-ouverte-open-licence
- Modifications : seuls les prénoms et les noms les plus fréquents sont repris, réduits en
  minuscules sans accents, sans aucun effectif ; pour les noms, seuls ceux qui sont aussi des
  mots courants.

## Version navigateur : Python et ses bibliothèques

La version navigateur (`navigateur/`, publiée sur le site dans `en-ligne/`) distribue, sans
modification, Python compilé en WebAssembly et les bibliothèques dont le code a besoin. Chacune
reste sous sa propre licence ; son texte est publié avec elle (dossier `en-ligne/pyodide/` : fichiers
`LICENSE-*.txt`, et dossier `*.dist-info` à l'intérieur de chaque roue `.whl`).

| Composant | Version | Licence | Source |
| --- | --- | --- | --- |
| Pyodide (Python en WebAssembly, chargeur) | 314.0.8 | Mozilla Public License 2.0 | https://github.com/pyodide/pyodide |
| Python et sa bibliothèque standard | 3.14.2 | Python Software Foundation License 2.0 | https://www.python.org |
| lxml (avec libxml2 et libxslt, licence MIT) | 6.1.3 | BSD 3 clauses | https://lxml.de |
| cryptography (avec OpenSSL, licence Apache 2.0) | 47.0.0 | Apache 2.0 ou BSD 3 clauses | https://cryptography.io |
| cffi | 2.0.0 | MIT | https://cffi.readthedocs.io |
| pycparser | 3.0 | BSD 3 clauses | https://github.com/eliben/pycparser |
| six | 1.17.0 | MIT | https://github.com/benjaminp/six |
| typing_extensions | 4.15.0 | Python Software Foundation License 2.0 | https://github.com/python/typing_extensions |
| python-docx | 1.2.0 | MIT | https://github.com/python-openxml/python-docx |
| openpyxl | 3.1.5 | MIT | https://foss.heptapod.net/openpyxl/openpyxl |
| et_xmlfile | 2.0.0 | MIT | https://foss.heptapod.net/openpyxl/et_xmlfile |

Pyodide est sous Mozilla Public License 2.0 : son code source est disponible à l'adresse
ci-dessus, à l'étiquette `314.0.8`. Ces fichiers sont copiés tels quels depuis npm, le dépôt de
paquets de Pyodide et PyPI, vérifiés par leur empreinte SHA-256
(`packaging/construire_navigateur.py`).

## Régénérer ces fichiers

`packaging/construire_dictionnaire.py` les reconstruit hors ligne à partir des fichiers sources.
L'application ne télécharge rien.
