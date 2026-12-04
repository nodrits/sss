<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ClassTypesTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        DB::table('class_types')->delete();

        // Sunrise class types (replaces the Nigerian Creche / Pre Nursery /
        // Junior & Senior Secondary system). Codes are used by the Settings
        // page fee keys (next_term_fees_<lowercase code>) and by
        // Qs::getMarkType() ('N' -> nursery, 'P' -> primary, 'S' -> senior;
        // 'M' has no special mark type and falls through as-is).
        $data = [
            ['name' => 'Nursery', 'code' => 'N'],
            ['name' => 'Primary', 'code' => 'P'],
            ['name' => 'Middle', 'code' => 'M'],
            ['name' => 'Secondary', 'code' => 'S'],
        ];

        DB::table('class_types')->insert($data);

    }
}
