<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class StudentRecordsTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        // Intentionally seeds ZERO demo students.
        // The upstream demo student ("Student CJ") and the factory students
        // (3 per section) were removed: real students are added by the
        // principal later through the app. This seeder is kept (and kept
        // in DatabaseSeeder's call list) so the seed chain stays intact.
    }
}
