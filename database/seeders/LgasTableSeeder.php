<?php
namespace Database\Seeders;

use App\Models\Lga;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;


class LgasTableSeeder extends Seeder
{

    public function run()
    {
        DB::table('lgas')->delete();

        // Pakistani districts, mapped to the province ids seeded by
        // StatesTableSeeder (1 Punjab, 2 Sindh, 3 Khyber Pakhtunkhwa,
        // 4 Balochistan, 5 Gilgit-Baltistan, 6 Azad Jammu & Kashmir,
        // 7 Islamabad Capital Territory). Parallel arrays, same structure
        // as the upstream seeder. Add more districts later via the app.
        $state_id = [
            1, 1, 1, 1, 1, 1, 1, 1,  // Punjab
            2, 2, 2, 2,              // Sindh
            3, 3, 3, 3,              // Khyber Pakhtunkhwa
            4, 4, 4,                 // Balochistan
            5, 5,                    // Gilgit-Baltistan
            6, 6,                    // Azad Jammu & Kashmir
            7,                       // Islamabad Capital Territory
        ];

        $lgas = [
            'Rawalpindi', 'Lahore', 'Faisalabad', 'Multan', 'Gujranwala', 'Sialkot', 'Bahawalpur', 'Sargodha',
            'Karachi', 'Hyderabad', 'Sukkur', 'Larkana',
            'Peshawar', 'Abbottabad', 'Mardan', 'Swat',
            'Quetta', 'Gwadar', 'Turbat',
            'Gilgit', 'Skardu',
            'Muzaffarabad', 'Mirpur',
            'Islamabad',
        ];

        for($i=0; $i<count($lgas); $i++){
            Lga::create(['state_id' => $state_id[$i], 'name' => $lgas[$i]]);
        }
    }

}
