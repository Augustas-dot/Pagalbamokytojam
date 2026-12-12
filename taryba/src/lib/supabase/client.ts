"use client";

import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Naršyklės klientas – naudojamas TIK autentifikacijai (prisijungimas,
 * registracija, slaptažodžio atkūrimas). Sesija saugoma slapukuose, todėl
 * serveris ją mato iš karto. Duomenys skaitomi ir keičiami serveryje.
 */
export function createClient() {
  return createBrowserClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseKey);
}
