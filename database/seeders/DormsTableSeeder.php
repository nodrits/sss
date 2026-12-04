<?php
namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DormsTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        DB::table('dorms')->delete();

        // Neutral names (replaces the Nigerian Faith/Peace/Grace/Success/
        // Trust Hostel names). Sunrise has no boarding yet — these two rows
        // are placeholders; delete them in the app if dorms are not needed.
        $data = [
            ['name' => 'Boys Hostel'],
            ['name' => 'Girls Hostel'],
        ];
        DB::table('dorms')->insert($data);
    }
}
