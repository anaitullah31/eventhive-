import app from "./app";
import { initDb } from "./config/db";
import config from "./config/env";


const main = async () => {

    initDb();

    app.listen(config.port, () => {
        console.log(`Example app listening on port ${config.port}`)
    })

}

main()