import requests
import sys
import json
from datetime import datetime

class MemoryTunesAPITester:
    def __init__(self, base_url="https://memorytunes.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{self.base_url}/", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Message: {data.get('message', 'No message')}"
            self.log_test("API Root Endpoint", success, details)
            return success
        except Exception as e:
            self.log_test("API Root Endpoint", False, str(e))
            return False

    def test_get_songs_empty(self):
        """Test getting songs when library is empty"""
        try:
            response = requests.get(f"{self.base_url}/songs", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                songs = response.json()
                details += f", Songs count: {len(songs)}"
            self.log_test("Get Songs (Empty Library)", success, details)
            return success, response.json() if success else []
        except Exception as e:
            self.log_test("Get Songs (Empty Library)", False, str(e))
            return False, []

    def test_generate_song(self):
        """Test song generation with valid input"""
        test_data = {
            "notes": "The mitochondria is the powerhouse of the cell. It produces ATP through cellular respiration and is essential for energy production in eukaryotic cells.",
            "genre": "Pop",
            "title": "Biology Test Song"
        }
        
        try:
            print(f"🔄 Generating song... (this may take 30-60 seconds)")
            response = requests.post(
                f"{self.base_url}/songs/generate", 
                json=test_data, 
                timeout=120  # Extended timeout for AI generation
            )
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                song = response.json()
                # Validate required fields
                required_fields = ['id', 'title', 'genre', 'lyrics', 'audio_base64', 'duration']
                missing_fields = [field for field in required_fields if field not in song]
                
                if missing_fields:
                    success = False
                    details += f", Missing fields: {missing_fields}"
                else:
                    details += f", Song ID: {song['id']}, Duration: {song['duration']}s"
                    # Check if audio data exists
                    if len(song['audio_base64']) > 100:
                        details += ", Audio data present"
                    else:
                        details += ", Audio data missing/invalid"
                        success = False
                        
            self.log_test("Generate Song", success, details)
            return success, response.json() if success else None
        except Exception as e:
            self.log_test("Generate Song", False, str(e))
            return False, None

    def test_get_song_by_id(self, song_id):
        """Test getting a specific song by ID"""
        try:
            response = requests.get(f"{self.base_url}/songs/{song_id}", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                song = response.json()
                details += f", Retrieved song: {song.get('title', 'No title')}"
            self.log_test("Get Song by ID", success, details)
            return success
        except Exception as e:
            self.log_test("Get Song by ID", False, str(e))
            return False

    def test_get_songs_with_data(self):
        """Test getting songs when library has data"""
        try:
            response = requests.get(f"{self.base_url}/songs", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                songs = response.json()
                details += f", Songs count: {len(songs)}"
                if len(songs) > 0:
                    details += f", First song: {songs[0].get('title', 'No title')}"
            self.log_test("Get Songs (With Data)", success, details)
            return success
        except Exception as e:
            self.log_test("Get Songs (With Data)", False, str(e))
            return False

    def test_delete_song(self, song_id):
        """Test deleting a song"""
        try:
            response = requests.delete(f"{self.base_url}/songs/{song_id}", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                result = response.json()
                details += f", Message: {result.get('message', 'No message')}"
            self.log_test("Delete Song", success, details)
            return success
        except Exception as e:
            self.log_test("Delete Song", False, str(e))
            return False

    def test_invalid_requests(self):
        """Test API error handling"""
        # Test invalid song generation (missing required fields)
        try:
            response = requests.post(f"{self.base_url}/songs/generate", json={}, timeout=10)
            success = response.status_code == 422  # Validation error expected
            details = f"Status: {response.status_code} (Expected 422 for validation error)"
            self.log_test("Invalid Song Generation", success, details)
        except Exception as e:
            self.log_test("Invalid Song Generation", False, str(e))

        # Test getting non-existent song
        try:
            response = requests.get(f"{self.base_url}/songs/nonexistent-id", timeout=10)
            success = response.status_code == 404
            details = f"Status: {response.status_code} (Expected 404 for not found)"
            self.log_test("Get Non-existent Song", success, details)
        except Exception as e:
            self.log_test("Get Non-existent Song", False, str(e))

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting MemoryTunes API Tests")
        print(f"📍 Testing endpoint: {self.base_url}")
        print("=" * 50)

        # Test 1: API Root
        if not self.test_api_root():
            print("❌ API is not accessible. Stopping tests.")
            return False

        # Test 2: Get songs (empty)
        self.test_get_songs_empty()

        # Test 3: Generate song (main functionality)
        song_generated, song_data = self.test_generate_song()
        song_id = song_data['id'] if song_data else None

        if song_generated and song_id:
            # Test 4: Get song by ID
            self.test_get_song_by_id(song_id)
            
            # Test 5: Get songs (with data)
            self.test_get_songs_with_data()
            
            # Test 6: Delete song
            self.test_delete_song(song_id)

        # Test 7: Error handling
        self.test_invalid_requests()

        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed. Check details above.")
            return False

def main():
    tester = MemoryTunesAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    results = {
        "timestamp": datetime.now().isoformat(),
        "total_tests": tester.tests_run,
        "passed_tests": tester.tests_passed,
        "success_rate": f"{(tester.tests_passed/tester.tests_run)*100:.1f}%" if tester.tests_run > 0 else "0%",
        "test_details": tester.test_results
    }
    
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())