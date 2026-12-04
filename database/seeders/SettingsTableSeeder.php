<?php
namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SettingsTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        DB::table('settings')->delete();

        /*
         * Sunrise School System — fee mapping (monthly PKR, RULES-KEPT.md #1).
         * The Settings page renders one "next term fees" field per class type
         * (settings.blade.php reads next_term_fees_<lowercase class-type code>),
         * so the keys follow the Sunrise class-type codes (N/P/M/S):
         *   next_term_fees_n (Nursery)   = 3000  -> Nursery-KG monthly Rs 3,000
         *   next_term_fees_p (Primary)   = 3500  -> Class 1-5 monthly Rs 3,500
         *   next_term_fees_m (Middle)    = 4000  -> Class 6-8 monthly Rs 4,000
         *   next_term_fees_s (Secondary) = 5000  -> Class 9-10 monthly Rs 5,000
         * Admission fee Rs 2,000 (one-time) has no settings key — it is charged
         * via the payments module, not the next-term-fees fields.
         * Old Nigerian keys (next_term_fees_j / _pn / _c) are dropped.
         */

        $data = [
            ['type' => 'current_session', 'description' => '2026-2027'],
            ['type' => 'system_title', 'description' => 'SSS'],
            ['type' => 'system_name', 'description' => 'Sunrise School System'],
            ['type' => 'term_ends', 'description' => '5/31/2027'],
            ['type' => 'term_begins', 'description' => '8/1/2026'],
            ['type' => 'phone', 'description' => '+92 312 5913027'],
            ['type' => 'address', 'description' => 'I-14, Islamabad'],
            ['type' => 'system_email', 'description' => 'nodrits@gmail.com'],
            ['type' => 'alt_email', 'description' => ''],
            ['type' => 'email_host', 'description' => ''],
            ['type' => 'email_pass', 'description' => ''],
            ['type' => 'lock_exam', 'description' => 0],
            ['type' => 'logo', 'description' => ''],
            ['type' => 'next_term_fees_n', 'description' => '3000'],
            ['type' => 'next_term_fees_p', 'description' => '3500'],
            ['type' => 'next_term_fees_m', 'description' => '4000'],
            ['type' => 'next_term_fees_s', 'description' => '5000'],
        ];

        DB::table('settings')->insert($data);

    }
}
