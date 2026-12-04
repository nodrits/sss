<?php
namespace Database\Seeders;

use App\Models\State;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class StatesTableSeeder extends Seeder
{

    public function run()
    {
        DB::table('states')->delete();

        // Pakistani provinces / territories (replaces the 37 Nigerian states).
        // Insert order defines the ids used by LgasTableSeeder:
        //   1 Punjab, 2 Sindh, 3 Khyber Pakhtunkhwa, 4 Balochistan,
        //   5 Gilgit-Baltistan, 6 Azad Jammu & Kashmir,
        //   7 Islamabad Capital Territory
        $states = [
            'Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Gilgit-Baltistan', 'Azad Jammu & Kashmir', 'Islamabad Capital Territory',
        ];

        foreach ($states as $state) {
            State::create(['name' => $state]);
        }
    }

}
