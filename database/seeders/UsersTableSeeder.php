<?php
namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UsersTableSeeder extends Seeder
{

    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        DB::table('users')->delete();

        $this->createSuperAdmin();
    }

    /**
     * Creates ONLY the Super Admin (Principal Nouman Asif).
     *
     * The password is a RANDOM bcrypt hash generated at seed time — no
     * plaintext password is stored or recorded anywhere in this file.
     * The real password MUST be set after seeding via artisan tinker, e.g.:
     *   $u = \App\User::where('username', 'nouman')->first();
     *   $u->password = \Illuminate\Support\Facades\Hash::make('<new-password>');
     *   $u->save();
     * Until then, this account cannot be logged into with any known password.
     *
     * All demo accounts from the upstream project (admin / teacher / parent /
     * accountant with public demo passwords) and the factory accounts
     * (createManyUsers) were deliberately DELETED, not kept.
     */
    protected function createSuperAdmin()
    {
        // Random 32-char secret, hashed immediately; plaintext is never saved.
        $password = Hash::make(Str::random(32));

        $d = [
            ['name' => 'Nouman Asif',
                'email' => 'nodrits@gmail.com',
                'username' => 'nouman',
                'password' => $password,
                'user_type' => 'super_admin',
                'code' => strtoupper(Str::random(10)),
                'remember_token' => Str::random(10),
            ],
        ];
        DB::table('users')->insert($d);
    }
}
