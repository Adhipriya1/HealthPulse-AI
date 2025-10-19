/*
  # Add Profile Creation Trigger

  1. Changes
    - Creates a trigger function to automatically create a profile when a new user signs up
    - Adds a trigger on auth.users table that fires after insert
    - Extracts user metadata (full_name, role) from raw_user_meta_data
    - Ensures profile is created with user's email and metadata

  2. Security
    - Function runs with SECURITY DEFINER to have permission to insert into profiles
    - Only fires on new user creation in auth.users
*/

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'nurse')
  );
  RETURN NEW;
END;
$$;

-- Create trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
