<?php

namespace Database\Seeders;

use App\Models\MyClass;
use App\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SubjectsTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        DB::table('subjects')->delete();

        $this->createSubjects();
    }

    protected function createSubjects()
    {
        $subjects = ['English', 'Mathematics', 'Urdu', 'Science', 'Islamiat', 'Pakistan Studies'];
        $sub_slug = ['Eng', 'Math', 'Urdu', 'Sci', 'Isl', 'PakSt'];

        // subjects.teacher_id is NOT NULL in the migration, so a teacher_id
        // must be supplied. No teacher accounts are seeded (real teachers are
        // added by the principal later), so subjects are temporarily assigned
        // to the Super Admin (id 1). Reassign to real teachers via the app
        // once teacher accounts exist.
        $teacher_id = User::where(['user_type' => 'super_admin'])->first()->id;
        $my_classes = MyClass::all();

        foreach ($my_classes as $my_class) {

            $data = [];

            foreach ($subjects as $i => $subject) {
                $data[] = [
                    'name' => $subject,
                    'slug' => $sub_slug[$i],
                    'my_class_id' => $my_class->id,
                    'teacher_id' => $teacher_id,
                ];
            }

            DB::table('subjects')->insert($data);
        }

    }

}
