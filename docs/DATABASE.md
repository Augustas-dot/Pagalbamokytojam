# PAGALBA – duomenų bazė

Schema aprašyta migracijose `supabase/migrations/` (vienintelis tiesos šaltinis). TypeScript tipai generuojami: `npm run db:types`.

| Migracija | Turinys |
|---|---|
| `…0100_core_schema.sql` | Tipai (enum), lentelės, indeksai, trigeriai, pranešimų ir istorijos logika, RPC funkcijos |
| `…0200_rls_policies.sql` | Teisės (GRANT), RLS politikos, Realtime publikacija |
| `…0300_storage.sql` | Privatūs segmentai `request-files`, `deliverables` ir jų politikos |
| `…0400_scheduled_jobs.sql` | `send_event_reminders()` + `pg_cron` užduotis (kasdien 06:00 UTC) |
| `…0500_maintenance.sql` | `orphan_storage_objects()` – nepanaudotų įkėlimų paieška (tik serveriui) |

## Ryšiai

```
auth.users 1─1 profiles ─┬─< requests ─┬─< request_files  (>─ messages, kai priedas)
                         │             ├─< request_links
                         │             ├─< messages ──> deliverables (pakeitimų prašymo versija)
                         │             ├─< deliverables
                         │             ├─< internal_notes   (tik administratoriams)
                         │             ├─< request_activity (public / internal)
                         │             └─< notifications
                         ├─< notifications
                         └─< invitations (invited_by / accepted_user_id)
app_settings (viena eilutė, id = 1)
rate_limit_events (tik serveriui)
```

Ištrynus užklausą kaskadiškai ištrinami visi jos įrašai; saugyklos objektus prieš tai pašalina serverio veiksmas (`purgeRequestFiles`).

## Tipai

- `user_role`: `teacher`, `admin`
- `account_status`: `active`, `pending` (laukia patvirtinimo), `suspended`
- `request_category`: `music`, `event`, `computer`, `software`, `documents`, `other`
- `request_status`: `new` → `reviewing` → `needs_info` / `approved` → `in_progress` → `awaiting_teacher` → `ready_for_review` → `completed`; bet kada `cancelled`
- `request_priority`: `low`, `normal`, `high`, `urgent`

## Lentelės

| Lentelė | Paskirtis | Svarbūs stulpeliai |
|---|---|---|
| `app_settings` | Platformos nustatymai | `platform_name`, `tagline`, `logo_url` (tik https), `support_email`, `organization_name`, `allow_registration`, `require_approval`, `max_upload_mb`, `file_retention_days`, `request_prefix` |
| `profiles` | Naudotojo profilis (1:1 su `auth.users`) | `full_name`, `email`, `role`, `account_status`, `email_notifications` |
| `requests` | Užklausa | `request_number` (trigeris: `PG-2026-0001`), `user_id`, `title`, `category`, `description`, `status`, `priority`, `due_date`, `event_date`/`event_start_time`/`event_end_time`/`event_location`, `form_data` (kategorijos atsakymai, JSON ≤ 64 KB), `completed_at`, `cancelled_at` |
| `request_files` | Mokytojo failai | `storage_path` (`{uid}/{uuid}/{vardas}`), `file_category` (`original`/`additional`/`message`), `message_id`, `sort_order`, `file_type`, `file_size` |
| `request_links` | Nuorodos (http/https) | `url`, `label` |
| `messages` | Susirašinėjimas | `kind` (`message`/`revision_request`/`acceptance`/`cancellation`), `deliverable_id`, `read_at` |
| `deliverables` | Rezultatai | `storage_path` (`{request_id}/{uuid}/{vardas}`), `version_number` (1–99), `is_final`, `description` |
| `internal_notes` | Vidinės pastabos | `admin_id`, `note` |
| `request_activity` | Istorija | `action`, `old_value`, `new_value`, `visibility` (`public`/`internal`) |
| `notifications` | Pranešimai | `user_id`, `type`, `title`, `content`, `related_request_id`, `is_read`, `emailed_at` (el. laiškų eilė) |
| `invitations` | Pakvietimai | `email`, `full_name`, `token_hash` (SHA-256; pats žetonas nesaugomas), `expires_at`, `accepted_at`, `revoked_at` |
| `rate_limit_events` | Dažnio ribojimas | `key`, `created_at` |

## Trigeriai ir funkcijos

- `handle_new_user` – sukuria profilį; rolė **visada** `teacher`, pradinė būsena tik iš `app_metadata` (nustato serveris).
- `handle_user_initial_status` – GoTrue `app_metadata` įrašo atskiru UPDATE po INSERT, todėl šis trigeris pritaiko `initial_status` (pvz., `pending`), kai jis atsiranda pirmą kartą. Serverio veiksmas `register` papildomai nustato ir patikrina būseną (jei nepavyksta – paskyra ištrinama).
- `protect_profile_columns` – neleidžia ne administratoriui keisti `role`, `account_status`, `email`.
- `requests_before_insert/update` – numeris, `completed_at`/`cancelled_at`, renginio priminimo atstatymas.
- `requests_after_insert/update`, `messages_after_insert`, `deliverables_after_insert`, `request_files_after_insert`, `request_links_after_insert`, `internal_notes_after_insert` – istorija ir pranešimai (lietuviškai). Mokytojo atsakymas perkelia `needs_info → reviewing`, `awaiting_teacher → in_progress`.
- Mokytojo veiksmai (`security definer`, su tikrinimais): `teacher_cancel_request`, `teacher_accept_request`, `teacher_request_changes`, `mark_request_messages_read`.
- Administratoriaus: `admin_set_account_status`.
- Tik serveriui (`service_role`): `check_rate_limit`, `storage_object_meta`, `orphan_storage_objects`.
- Pagalbinės: `is_admin()`, `is_active_member()`, `can_access_request(id)`, `vilnius_today()`.

## Prieigos taisyklės (RLS)

| Lentelė | Mokytojas (aktyvus) | Administratorius | Anonimas |
|---|---|---|---|
| `profiles` | skaito/keičia tik savo (`full_name`, `email_notifications`) | visus | – |
| `requests` | skaito savo, kuria savo; keisti/trinti negali (tik per RPC) | viską | – |
| `request_files`, `request_links` | savo užklausų; kuria tik savo vardu ir savo aplanke; `original` – tik 10 min. po sukūrimo | viską | – |
| `messages` | savo užklausų; kuria tik `kind = 'message'` | viską | – |
| `deliverables` | skaito savo užklausų | viską | – |
| `internal_notes` | **nieko** | viską | – |
| `request_activity` | tik `public` savo užklausų | viską | – |
| `notifications` | tik savo | tik savo | – |
| `invitations` | – | skaito (kuria serveris) | – |
| `app_settings` | skaito | skaito, keičia | skaito |

Neaktyvus (`pending`, `suspended`) naudotojas nemato jokių užklausų duomenų.

### Saugykla

- Abu segmentai privatūs, su MIME sąrašu ir dydžio riba (atnaujinama iš nustatymų).
- `request-files`: įkelti gali aktyvus naudotojas tik į `{savo uid}/...`.
- `deliverables`: įkelti gali tik administratorius.
- Skaitymo, keitimo ir trynimo politikų naršyklei nėra: atsisiunčiama tik per serverio sukurtas pasirašytas nuorodas, trinama tik serveryje.

## Duomenų saugojimas

- `file_retention_days` nustačius, užbaigtų/atšauktų užklausų failai ir rezultatai ištrinami po nurodyto laiko (priežiūros užduotis arba mygtukas nustatymuose); įrašai ir žinutės lieka.
- Nepanaudoti įkėlimai (> 72 val., nesusieti su įrašu) šalinami priežiūros metu.
- Pasibaigę dažnio ribojimo įrašai valomi automatiškai.
