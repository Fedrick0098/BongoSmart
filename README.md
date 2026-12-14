# BongoSmart

BongoSmart ni tovuti ya zana za bure zinazolenga watumiaji wa Tanzania. Muonekano wake ni mobile-first, una Kiswahili/English na vikokotoo vya msingi.

## Zana za sasa
- GPA calculator: weighted GPA kwa grade points na credits (masomo 3 ya mfano).
- Business profit: mapato ukitoa gharama.
- Simple interest: makadirio ya riba rahisi na jumla.

## Public na Admin
- Wageni wanatumia ukurasa mkuu na vikokotoo bila kuingia.
- Admin anaingia kupitia `/admin`.
- Backend ya FastAPI inatoa API ya login na dashboard.
- Hakuna username, password, hash au session secret iliyowekwa kwenye source code.
- Login inatumia scrypt password hashing, HMAC-signed session cookie (HttpOnly, Secure, SameSite=Lax), na rate limiting.

## Deployment
Mradi umeandaliwa kwa Railway kupitia `railway.json`. Weka environment variables hizi kwenye service kabla ya kuweka login live:
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD_SALT` — random salt ya angalau bytes 16, hex format.
- `ADMIN_PASSWORD_HASH` — scrypt hash ya password, 32 bytes katika hex format.
- `SESSION_SECRET` — random secret yenye angalau herufi 32.

Password hash inatengenezwa kwa Python:
```python
import hashlib, os
salt = os.urandom(16)
password = input("Admin password: ")
digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
print("ADMIN_PASSWORD_SALT=" + salt.hex())
print("ADMIN_PASSWORD_HASH=" + digest.hex())
```

Tengeneza `SESSION_SECRET` tofauti kwa kutumia generator salama ya random. Usiweke password au secret kwenye GitHub.

## Kuendesha locally
```bash
pip install -r requirements.txt
uvicorn main:app --reload
```

## Tahadhari kabla ya uzinduzi
- Badilisha password iliyowahi kutumwa kwenye mazungumzo kabla ya kutumia admin live.
- Admin dashboard ya awali ni msingi wa login na overview; CRUD ya makala/zana na database bado haijaongezwa.
- GPA scales hutofautiana kwa taasisi.
- Loan calculator ni riba rahisi tu, si quotation ya benki.
- Ongeza Privacy, About na Contact pages pamoja na maudhui ya asili kabla ya kuomba matangazo.
